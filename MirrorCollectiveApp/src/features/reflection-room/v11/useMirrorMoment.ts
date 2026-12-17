/**
 * Mirror Moment interaction state (handoff V1.1 §9, §11, §13, §14; product
 * decision 2026-12-17: tap opens the practice, practices repeat freely).
 *
 *  - Tapping an option (`choose`) fetches that family's practice for the
 *    snapshot_id the user saw and opens it; there is no separate Continue
 *    step. One idempotency key per attempt (RecommendAttemptKeys): a retry of
 *    the same snapshot + family after a failure reuses it; Close, Done or a
 *    refused key start a new attempt.
 *  - stale_snapshot, family_not_in_snapshot and trend_mismatch refresh the
 *    shared snapshot and ask the user to choose again; cooldown_active (older
 *    backends) / no_eligible_practice keep the options with a message; an
 *    idempotency error shows the generic line and drops the key; other
 *    failures keep the key for a retry. write_in_progress is retried with the
 *    same key inside requestPractice / PracticeCompletion.
 *  - On Done, recommendation_mismatch and recommendation_not_found (expired)
 *    close the practice, refresh and ask the user to choose again. The app
 *    never opens a different practice on its own after the user finished one.
 *  - A practice opens with its own PracticeCompletion (one
 *    completion_event_id per run). The phase keeps the action label of the
 *    tapped option: the overlay's title (Figma 7128:8861). Completions carry
 *    `helpful: null` (Figma has no helpful question). Done reports success
 *    only after the server accepted it; then the practice closes, the
 *    snapshot is refreshed (scores are never changed by the app) and
 *    `completionId` holds the latest accepted completion. The user stays on
 *    Mirror Moment and may run any practice again, any number of times; the
 *    screen's CONTINUE (shown once `completionId` is set) opens Practice
 *    Complete. Leaving a practice without Done records nothing.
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
      /** The tapped option's action_label. */
      actionLabel: string;
      saving: boolean;
      failed: boolean;
    };

export interface MirrorMomentDeps {
  client: RRClientV11;
  store: SnapshotStore;
  snapshotId: string | null;
  loops: readonly LoopV11[];
}

export interface MirrorMoment {
  /** The tapped option while its practice loads or its outcome shows. */
  selected: LoopV11 | null;
  phase: MomentPhase;
  /** Latest completion accepted this visit; null until the first Done. */
  completionId: string | null;
  /** Fetch and open the practice for a tapped option. */
  choose: (family: LoopFamily) => Promise<void>;
  done: () => Promise<void>;
  close: () => void;
}

const IDLE: MomentPhase = { kind: 'idle' };

export function useMirrorMoment(deps: MirrorMomentDeps): MirrorMoment {
  const { client, store, snapshotId, loops } = deps;
  const [family, setFamily] = useState<LoopFamily | null>(null);
  const [phase, setPhase] = useState<MomentPhase>(IDLE);
  const [completionId, setCompletionId] = useState<string | null>(null);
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

  /** Recommend for the tapped family and open it; caller holds `busy`. */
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
          actionLabel: loop.action_label,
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

  const choose = useCallback(
    async (next: LoopFamily) => {
      const loop = loops.find(l => l.loop_family === next);
      if (loop === undefined || snapshotId === null || busy.current) return;
      busy.current = true;
      setFamily(next);
      try {
        await recommend(loop, snapshotId);
      } finally {
        busy.current = false;
      }
    },
    [loops, recommend, snapshotId],
  );

  /** Done failed for a reason the frozen request can never fix. */
  const recoverFromCompletionError = useCallback(
    (err: unknown): boolean => {
      if (isSnapshotMismatch(err) || isCode(err, 'recommendation_not_found')) {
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
      if (isIdempotencyMisuse(err)) {
        logProgrammingError(err, 'POST /practice/complete');
      }
      return false;
    },
    [keys, store],
  );

  const done = useCallback(async () => {
    const run = completion.current;
    if (phase.kind !== 'practice' || run === null || busy.current) return;
    busy.current = true;
    setPhase({ ...phase, saving: true, failed: false });
    try {
      const accepted = await run.submit();
      busy.current = false;
      completion.current = null;
      keys.reset();
      // Refresh without resubmitting anything; a failed refresh keeps the
      // last good snapshot and never undoes the saved completion (§13).
      store.refresh().catch(() => undefined);
      if (!mounted.current) return;
      setFamily(null);
      setPhase(IDLE);
      setCompletionId(accepted.completion_id);
    } catch (err) {
      busy.current = false;
      if (!mounted.current) return;
      if (recoverFromCompletionError(err)) return;
      setPhase(p =>
        p.kind === 'practice' ? { ...p, saving: false, failed: true } : p,
      );
    }
  }, [keys, phase, recoverFromCompletionError, store]);

  const close = useCallback(() => {
    if (busy.current && phase.kind === 'practice') return;
    completion.current = null;
    keys.reset();
    setFamily(null);
    setPhase(IDLE);
  }, [keys, phase.kind]);

  return {
    selected,
    phase,
    completionId,
    choose,
    done,
    close,
  };
}
