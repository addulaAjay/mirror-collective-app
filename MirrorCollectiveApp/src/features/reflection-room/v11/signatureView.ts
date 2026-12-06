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
 *  - no loops while analysis is pending/failed → a processing or retry message,
 *    never one of the empty-result messages above (§7, §14)
 *
 * On top of a snapshot, a notice says when what is shown is not freshly
 * analysed: extraction pending/failed, the latest refresh failed, or the
 * device is offline (a network failure). None of them ever replaces the last
 * good snapshot with an empty, calm-looking result. A stale snapshot carries
 * a notice with its last-updated (evidence) time.
 */

import { RRApiErrorV11 } from './client';
import type { SnapshotStoreState } from './snapshotStore';
import type { LoopV11 } from './types';

/** Signature shows at most three families (handoff §9). */
export const SIGNATURE_MAX_CARDS = 3;

export type SignatureMessage =
  | 'insufficient_evidence'
  | 'stale'
  | 'no_active'
  | 'analysis_pending'
  | 'analysis_error';

export interface SignatureNotice {
  /**
   * `offline`: the latest refresh failed because the network was
   * unreachable. `refresh_failed`: it failed for any other reason. `stale`:
   * no recent evidence; carries only the last-updated time (no Retry).
   */
  kind:
    | 'analysis_pending'
    | 'analysis_error'
    | 'refresh_failed'
    | 'offline'
    | 'stale';
  /**
   * ISO evidence time the shown data reflects: observed_through, or
   * generated_at when there is no evidence yet.
   */
  asOf: string | null;
}

export type SignatureView =
  | { kind: 'loading' }
  /** No snapshot at all; `offline` when the network was unreachable. */
  | { kind: 'error'; offline: boolean }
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

/** True when the error means the device could not reach the server. */
export function isOfflineError(error: Error | null): boolean {
  return error instanceof RRApiErrorV11 && error.code === 'network_error';
}

function isRefreshNotice(notice: SignatureNotice | null): boolean {
  return notice?.kind === 'refresh_failed' || notice?.kind === 'offline';
}

function noticeFor(state: SnapshotStoreState): SignatureNotice | null {
  const snap = state.snapshot;
  if (snap === null) return null;
  const asOf = snap.observed_through ?? snap.generated_at;
  // A failed refresh matters most: what is on screen may be out of date.
  if (state.error !== null) {
    return {
      kind: isOfflineError(state.error) ? 'offline' : 'refresh_failed',
      asOf,
    };
  }
  if (snap.analysis_status === 'pending') {
    return { kind: 'analysis_pending', asOf };
  }
  if (snap.analysis_status === 'error') {
    return { kind: 'analysis_error', asOf };
  }
  if (snap.status === 'stale') {
    return { kind: 'stale', asOf };
  }
  return null;
}

/** Echo Signature: up to three cards. */
export function signatureView(state: SnapshotStoreState): SignatureView {
  return snapshotView(state, SIGNATURE_MAX_CARDS);
}

/**
 * The shared state rules for every screen that reads the snapshot (Signature,
 * Map): only how many loops it shows differs.
 */
export function snapshotView(
  state: SnapshotStoreState,
  maxLoops: number,
): SignatureView {
  const snap = state.snapshot;
  if (snap === null) {
    return state.error !== null && !state.loading
      ? { kind: 'error', offline: isOfflineError(state.error) }
      : { kind: 'loading' };
  }

  const notice = noticeFor(state);
  if (snap.loops.length === 0 && snap.analysis_status !== 'complete') {
    // Nothing analysed to show yet: say so, never an empty-result claim.
    // Only a failed refresh is worth a notice on top of that.
    return {
      kind: 'message',
      message:
        snap.analysis_status === 'pending'
          ? 'analysis_pending'
          : 'analysis_error',
      notice: isRefreshNotice(notice) ? notice : null,
    };
  }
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
    loops: snap.loops.slice(0, maxLoops),
    notice,
  };
}
