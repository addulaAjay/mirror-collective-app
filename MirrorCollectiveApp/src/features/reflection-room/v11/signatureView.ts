/**
 * Echo Signature view model (handoff V1.1 §7, §9, §14).
 *
 * A pure function from the shared snapshot-store state to the one thing the
 * screen should render, so every state is decided (and tested) in one place:
 *
 *  - no snapshot yet       → loading, or error once the first fetch failed
 *  - insufficient_evidence → "Your map is taking shape…" + Open Mirror Chat
 *  - stale                 → "Share a new reflection to refresh your map."
 *  - ready, no loops       → "No strong patterns to show…"
 *  - ready with loops      → the first 3 loops, in the backend's ranking
 *
 * On top of a snapshot, a notice says when what is shown is not freshly
 * analysed: extraction pending/failed, or the latest refresh failed. Neither
 * ever replaces the last good snapshot with an empty, calm-looking result.
 */

import type { SnapshotStoreState } from './snapshotStore';
import type { LoopV11 } from './types';

/** Signature shows at most three families (handoff §9). */
export const SIGNATURE_MAX_CARDS = 3;

export type SignatureMessage = 'insufficient_evidence' | 'stale' | 'no_active';

export interface SignatureNotice {
  kind: 'analysis_pending' | 'analysis_error' | 'refresh_failed';
  /** ISO time the shown data reflects; null when the snapshot has none. */
  asOf: string | null;
}

export type SignatureView =
  | { kind: 'loading' }
  | { kind: 'error' }
  | {
      kind: 'cards';
      loops: readonly LoopV11[];
      notice: SignatureNotice | null;
    }
  | {
      kind: 'message';
      message: SignatureMessage;
      notice: SignatureNotice | null;
    };

function noticeFor(state: SnapshotStoreState): SignatureNotice | null {
  const snap = state.snapshot;
  if (snap === null) return null;
  // A failed refresh matters most: what is on screen may be out of date.
  if (state.error !== null) {
    return { kind: 'refresh_failed', asOf: snap.generated_at };
  }
  if (snap.analysis_status === 'pending') {
    return { kind: 'analysis_pending', asOf: snap.observed_through };
  }
  if (snap.analysis_status === 'error') {
    return { kind: 'analysis_error', asOf: snap.observed_through };
  }
  return null;
}

export function signatureView(state: SnapshotStoreState): SignatureView {
  const snap = state.snapshot;
  if (snap === null) {
    return state.error !== null && !state.loading
      ? { kind: 'error' }
      : { kind: 'loading' };
  }

  const notice = noticeFor(state);
  if (snap.status === 'insufficient_evidence') {
    return { kind: 'message', message: 'insufficient_evidence', notice };
  }
  if (snap.status === 'stale') {
    return { kind: 'message', message: 'stale', notice };
  }
  if (snap.loops.length === 0) {
    return { kind: 'message', message: 'no_active', notice };
  }
  return {
    kind: 'cards',
    loops: snap.loops.slice(0, SIGNATURE_MAX_CARDS),
    notice,
  };
}
