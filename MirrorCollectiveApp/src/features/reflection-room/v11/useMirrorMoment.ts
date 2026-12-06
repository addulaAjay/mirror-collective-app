/**
 * Mirror Moment interaction state (handoff V1.1 §9, §11, §13, §14).
 *
 *  - Selection is a family. It survives snapshot refreshes while that family
 *    is still among the shown loops, and is dropped when it is not.
 *  - Continue sends the selected family, its trend and the snapshot_id the
 *    user saw, with one idempotency key per attempt (RecommendAttemptKeys).
 *  - stale_snapshot refreshes the shared snapshot and lets the user retry;
 *    cooldown_active / no_eligible_practice keep the family visible with a
 *    message; other failures keep selection and key for a retry.
 *  - A practice opens with its own PracticeCompletion (one
 *    completion_event_id per run). Done reports success only after the
 *    server accepted it; then the snapshot is refreshed (scores are never
 *    changed by the app) and onCompleted is called exactly once.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import type { RRClientV11 } from './client';
import { PracticeCompletion } from './practiceCompletion';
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

  const continueToPractice = useCallback(async () => {
    if (selected === null || snapshotId === null || busy.current) return;
    busy.current = true;
    setPhase({ kind: 'recommending' });
    const outcome = await requestPractice(
      client,
      {
        snapshot_id: snapshotId,
        loop_family: selected.loop_family,
        trend_state: selected.trend_state,
        source_screen: 'mirror_moment',
      },
      keys.keyFor(snapshotId, selected.loop_family),
    );
    busy.current = false;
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
    setPhase({
      kind: 'unavailable',
      reason: outcome.kind,
      nextEligibleAt:
        outcome.kind === 'cooldown' ? outcome.nextEligibleAt : null,
    });
    if (outcome.kind === 'stale') {
      // The store keeps its own error state; Retry is the user's next tap.
      store.refresh().catch(() => undefined);
    }
  }, [client, keys, selected, snapshotId, store]);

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
    } catch {
      busy.current = false;
      if (!mounted.current) return;
      setPhase(p =>
        p.kind === 'practice' ? { ...p, saving: false, failed: true } : p,
      );
    }
  }, [keys, onCompleted, phase, store]);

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
