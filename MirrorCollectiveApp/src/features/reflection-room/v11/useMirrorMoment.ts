/**
 * Mirror Moment interaction state (handoff V1.1 §9, §11, §13, §14).
 *
 *  - Selection is a family. It survives snapshot refreshes while that family
 *    is still among the shown loops, and is dropped when it is not.
 *  - Continue sends the selected family, its trend and the snapshot_id the
 *    user saw, with one idempotency key per attempt (RecommendAttemptKeys).
 *  - stale_snapshot, family_not_in_snapshot and trend_mismatch refresh the
 *    shared snapshot and ask the user to choose again; cooldown_active /
 *    no_eligible_practice keep the family visible with a message; an
 *    idempotency error shows the generic line and drops the key; other
 *    failures keep selection and key for a retry. write_in_progress is
 *    retried with the same key inside requestPractice / PracticeCompletion.
 *  - On Done, recommendation_mismatch closes the practice, refreshes and asks
 *    the user to choose again; recommendation_not_found (expired) fetches a
 *    new recommendation with a new key and opens it.
 *  - A practice opens with its own PracticeCompletion (one
 *    completion_event_id per run). Done reports success only after the
 *    server accepted it; then the snapshot is refreshed (scores are never
 *    changed by the app) and onCompleted is called exactly once.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import type { RRClientV11 } from './client';
import { PracticeCompletion } from './practiceCompletion';
import {
  isCode,
  isIdempotencyMisuse,
  isSnapshotMismatch,
  logProgrammingError,
} from './practiceErrors';
import { RecommendAttemptKeys, requestPractice } from './recommendPractice';
import type { SnapshotStore } from './snapshotStore';
import type {
  LoopFamily,
  LoopV11,
  RecommendPracticeResponseV11,
} from './types';

export type UnavailableReason = 'cooldown' | 'no_practice' | 'stale' | 'error';

export type MomentPhase =
  | { kind: 'idle' }
  | { kind: 'recommending' }
  | {
      kind: 'unavailable';
      reason: UnavailableReason;
      nextEligibleAt: string | null;
    }
  | {
      kind: 'practice';
      recommendation: RecommendPracticeResponseV11;
      helpful: boolean | null;
      saving: boolean;
      failed: boolean;
    };

export interface MirrorMomentDeps {
  client: RRClientV11;
  store: SnapshotStore;
  snapshotId: string | null;
  loops: readonly LoopV11[];
  onCompleted: (completionId: string) => void;
}

export interface MirrorMoment {
  selected: LoopV11 | null;
  phase: MomentPhase;
  select: (family: LoopFamily) => void;
  continueToPractice: () => Promise<void>;
  setHelpful: (value: boolean | null) => void;
  done: () => Promise<void>;
  close: () => void;
}

const IDLE: MomentPhase = { kind: 'idle' };

export function useMirrorMoment(deps: MirrorMomentDeps): MirrorMoment {
  const { client, store, snapshotId, loops, onCompleted } = deps;
  const [family, setFamily] = useState<LoopFamily | null>(null);
  const [phase, setPhase] = useState<MomentPhase>(IDLE);
  const keys = useRef(new RecommendAttemptKeys()).current;
  const completion = useRef<PracticeCompletion | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const selected = loops.find(l => l.loop_family === family) ?? null;

  const select = useCallback((next: LoopFamily) => {
    setFamily(next);
    setPhase(p => (p.kind === 'unavailable' ? IDLE : p));
  }, []);

  /** Recommend for the selected family and open it; caller holds `busy`. */
  const recommend = useCallback(
    async (loop: LoopV11, shownSnapshotId: string): Promise<void> => {
      setPhase({ kind: 'recommending' });
      const outcome = await requestPractice(
        client,
        {
          snapshot_id: shownSnapshotId,
          loop_family: loop.loop_family,
          trend_state: loop.trend_state,
          source_screen: 'mirror_moment',
        },
        keys.keyFor(shownSnapshotId, loop.loop_family),
      );
      if (!mounted.current) return;
      if (outcome.kind === 'practice') {
        const rec = outcome.recommendation;
        completion.current = new PracticeCompletion(client, {
          recommendation_id: rec.recommendation_id,
          snapshot_id: rec.snapshot_id,
          practice_id: rec.practice.id,
        });
        setPhase({
          kind: 'practice',
          recommendation: rec,
          helpful: null,
          saving: false,
          failed: false,
        });
        return;
      }
      if (outcome.kind === 'invalid_request') {
        // The key itself was refused; the next tap must not reuse it.
        keys.reset();
      }
      setPhase({
        kind: 'unavailable',
        reason: outcome.kind === 'invalid_request' ? 'error' : outcome.kind,
        nextEligibleAt:
          outcome.kind === 'cooldown' ? outcome.nextEligibleAt : null,
      });
      if (outcome.kind === 'stale') {
        // The store keeps its own error state; Retry is the user's next tap.
        store.refresh().catch(() => undefined);
      }
    },
    [client, keys, store],
  );

  const continueToPractice = useCallback(async () => {
    if (selected === null || snapshotId === null || busy.current) return;
    busy.current = true;
    try {
      await recommend(selected, snapshotId);
    } finally {
      busy.current = false;
    }
  }, [recommend, selected, snapshotId]);

  /** Done failed for a reason the frozen request can never fix. */
  const recoverFromCompletionError = useCallback(
    async (err: unknown): Promise<boolean> => {
      if (isSnapshotMismatch(err)) {
        completion.current = null;
        keys.reset();
        store.refresh().catch(() => undefined);
        setPhase({
          kind: 'unavailable',
          reason: 'stale',
          nextEligibleAt: null,
        });
        return true;
      }
      if (isCode(err, 'recommendation_not_found')) {
        completion.current = null;
        keys.reset();
        if (selected === null || snapshotId === null) {
          store.refresh().catch(() => undefined);
          setPhase({
            kind: 'unavailable',
            reason: 'stale',
            nextEligibleAt: null,
          });
          return true;
        }
        await recommend(selected, snapshotId);
        return true;
      }
      if (isIdempotencyMisuse(err)) {
        logProgrammingError(err, 'POST /practice/complete');
      }
      return false;
    },
    [keys, recommend, selected, snapshotId, store],
  );

  const setHelpful = useCallback((value: boolean | null) => {
    setPhase(p =>
      // Locked once a completion was attempted: retries resend the frozen
      // request, so the control must keep showing what was sent.
      p.kind === 'practice' && !p.saving && !p.failed
        ? { ...p, helpful: value }
        : p,
    );
  }, []);

  const done = useCallback(async () => {
    const run = completion.current;
    if (phase.kind !== 'practice' || run === null || busy.current) return;
    busy.current = true;
    setPhase({ ...phase, saving: true, failed: false });
    try {
      const accepted = await run.submit(phase.helpful);
      busy.current = false;
      completion.current = null;
      keys.reset();
      // Refresh without resubmitting anything; a failed refresh keeps the
      // last good snapshot and never undoes the saved completion (§13).
      store.refresh().catch(() => undefined);
      if (!mounted.current) return;
      setFamily(null);
      setPhase(IDLE);
      onCompleted(accepted.completion_id);
    } catch (err) {
      if (!mounted.current) {
        busy.current = false;
        return;
      }
      try {
        if (await recoverFromCompletionError(err)) return;
      } finally {
        busy.current = false;
      }
      if (!mounted.current) return;
      setPhase(p =>
        p.kind === 'practice' ? { ...p, saving: false, failed: true } : p,
      );
    }
  }, [keys, onCompleted, phase, recoverFromCompletionError, store]);

  const close = useCallback(() => {
    if (busy.current && phase.kind === 'practice') return;
    completion.current = null;
    keys.reset();
    setPhase(IDLE);
  }, [keys, phase.kind]);

  return {
    selected,
    phase,
    select,
    continueToPractice,
    setHelpful,
    done,
    close,
  };
}
