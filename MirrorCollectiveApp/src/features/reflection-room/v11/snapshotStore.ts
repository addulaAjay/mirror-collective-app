/**
 * The one snapshot store shared by Echo Signature, Echo Map and Mirror Moment
 * (handoff §9, §13, §14).
 *
 *  - Every refresh gets a sequence number; a response is applied only if no
 *    later request has already been applied, and never if its generated_at is
 *    older than the snapshot we hold. Late responses are ignored.
 *  - A failed or invalid response keeps the last good snapshot and the time it
 *    was received, so the screens can show "as of …" instead of going blank.
 *  - Payloads go through parseSnapshot; invalid data becomes an error.
 *  - clear() (session end) closes the store: refresh() is a no-op until a
 *    screen of the next session mounts and calls reopen(). Screens of the
 *    ended session (still mounted until the navigator swaps stacks) can
 *    therefore never refetch with the old account's token, nor loop on a
 *    "no token" 401 that ends the session again (handoff §14).
 */

import { parseSnapshot } from './parseSnapshot';
import type { SnapshotV11 } from './types';

export interface SnapshotStoreState {
  snapshot: SnapshotV11 | null;
  /** Device time (ms) the held snapshot was received. */
  receivedAt: number | null;
  loading: boolean;
  /** Error from the latest finished refresh, if it failed. */
  error: Error | null;
}

type Listener = (state: SnapshotStoreState) => void;

const INITIAL: SnapshotStoreState = {
  snapshot: null,
  receivedAt: null,
  loading: false,
  error: null,
};

function isOlder(candidate: SnapshotV11, held: SnapshotV11 | null): boolean {
  if (held === null) return false;
  return Date.parse(candidate.generated_at) < Date.parse(held.generated_at);
}

export class SnapshotStore {
  private state: SnapshotStoreState = INITIAL;
  private listeners = new Set<Listener>();
  private requested = 0;
  private applied = 0;
  /** Requests numbered at or below this were started before the last clear(). */
  private clearedThrough = 0;
  /** Set by clear(): no fetch until reopen(). */
  private closed = false;

  constructor(
    private readonly fetchSnapshot: () => Promise<unknown>,
    private readonly now: () => number = Date.now,
  ) {}

  getState(): SnapshotStoreState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Fetch a fresh snapshot. Resolves when this request has been handled. */
  async refresh(): Promise<void> {
    if (this.closed) return;
    const seq = ++this.requested;
    this.set({ ...this.state, loading: true });
    try {
      const snapshot = parseSnapshot(await this.fetchSnapshot());
      if (this.isDropped(seq) || isOlder(snapshot, this.state.snapshot)) {
        this.finish(seq);
        return;
      }
      this.applied = seq;
      this.set({
        snapshot,
        receivedAt: this.now(),
        loading: seq !== this.requested,
        error: null,
      });
    } catch (err) {
      if (this.isDropped(seq)) {
        this.finish(seq);
        return;
      }
      this.set({
        ...this.state,
        loading: seq !== this.requested,
        error: err instanceof Error ? err : new Error(String(err)),
      });
    }
  }

  /**
   * Drop everything (sign-out, account switch). Requests already in flight
   * belong to the previous session, so their responses and errors are ignored.
   */
  clear(): void {
    this.clearedThrough = this.requested;
    this.applied = this.requested;
    this.closed = true;
    this.set(INITIAL);
  }

  /** True after clear() until reopen(). */
  isClosed(): boolean {
    return this.closed;
  }

  /**
   * A screen mounted in a (new) signed-in session: allow fetches again. Only
   * a fresh mount calls this, never a screen left over from the ended one.
   */
  reopen(): void {
    this.closed = false;
  }

  /** Superseded by a newer applied response, or started before clear(). */
  private isDropped(seq: number): boolean {
    return seq < this.applied || seq <= this.clearedThrough;
  }

  private finish(seq: number): void {
    if (seq === this.requested && this.state.loading) {
      this.set({ ...this.state, loading: false });
    }
  }

  private set(next: SnapshotStoreState): void {
    this.state = next;
    this.listeners.forEach(l => l(next));
  }
}
