/**
 * Reflection Room rr-1.1 entry point for screens.
 *
 * One client and one SnapshotStore per app run, so Echo Signature, Echo Map
 * and Mirror Moment always read the same snapshot (handoff §9).
 */

import { useEffect, useSyncExternalStore } from 'react';

import { REFLECTION_ROOM_USE_MOCK } from '@constants/config';

import { MockRRClientV11, RealRRClientV11, type RRClientV11 } from './client';
import { SnapshotStore, type SnapshotStoreState } from './snapshotStore';

let client: RRClientV11 | null = null;
let store: SnapshotStore | null = null;

export function getRRClientV11(): RRClientV11 {
  if (!client) {
    client = REFLECTION_ROOM_USE_MOCK
      ? new MockRRClientV11()
      : new RealRRClientV11();
  }
  return client;
}

export function getSnapshotStore(): SnapshotStore {
  if (!store) {
    const c = getRRClientV11();
    store = new SnapshotStore(() => c.getSnapshot());
  }
  return store;
}

/** Test-only: inject a client (and reset the store built on it). */
export function __setRRClientV11ForTests(next: RRClientV11 | null): void {
  client = next;
  store = null;
}

/**
 * Subscribe to the shared snapshot. With `refreshOnMount`, fetches once when
 * the screen mounts (the room's first screen does this; the others reuse it).
 */
export function useRRSnapshot(
  opts: { refreshOnMount?: boolean } = {},
): SnapshotStoreState & {
  refresh: () => Promise<void>;
} {
  const s = getSnapshotStore();
  const state = useSyncExternalStore(
    cb => s.subscribe(cb),
    () => s.getState(),
  );
  const { refreshOnMount = false } = opts;
  useEffect(() => {
    if (refreshOnMount) {
      s.refresh().catch(() => undefined);
    }
  }, [refreshOnMount, s]);
  return { ...state, refresh: () => s.refresh() };
}

export * from './types';
export { RRApiErrorV11, MockRRClientV11, RealRRClientV11 } from './client';
export type { RRClientV11, MockScenario } from './client';
export { SnapshotStore } from './snapshotStore';
export { parseSnapshot, SnapshotContractError } from './parseSnapshot';
export {
  clearMotifSession,
  isMotifSessionValid,
  loadValidMotifSession,
  saveMotifSession,
} from './motifSession';
