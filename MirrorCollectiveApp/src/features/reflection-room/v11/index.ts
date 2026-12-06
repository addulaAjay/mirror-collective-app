/**
 * Reflection Room rr-1.1 entry point for screens.
 *
 * One client and one SnapshotStore per app run, so Echo Signature, Echo Map
 * and Mirror Moment always read the same snapshot (handoff §9).
 */

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

import { REFLECTION_ROOM_USE_MOCK } from '@constants/config';

import { MockRRClientV11, RealRRClientV11, type RRClientV11 } from './client';
import { clearMotifSession } from './motifSession';
import {
  MockPrefsClient,
  PreferencesStore,
  RealPrefsClient,
  type PrefsClient,
} from './preferences';
import { SnapshotStore, type SnapshotStoreState } from './snapshotStore';

let client: RRClientV11 | null = null;
let store: SnapshotStore | null = null;
let prefsClient: PrefsClient | null = null;
let prefsStore: PreferencesStore | null = null;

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

export function getPrefsClient(): PrefsClient {
  if (!prefsClient) {
    prefsClient = REFLECTION_ROOM_USE_MOCK
      ? new MockPrefsClient()
      : new RealPrefsClient();
  }
  return prefsClient;
}

/** The user's Reflection Room flags (Private Mode, reduced motion), §14. */
export function getPreferencesStore(): PreferencesStore {
  if (!prefsStore) {
    prefsStore = new PreferencesStore(getPrefsClient());
  }
  return prefsStore;
}

/**
 * Forget everything Reflection Room holds for the signed-in user: the shared
 * snapshot (derived patterns), the user's preference flags and the persisted
 * motif session. Call on every
 * session end (sign-out, account deletion, forced logout) so the next account
 * on this device never sees them (handoff §14 data handling). Responses still
 * in flight for the old session are dropped by SnapshotStore.clear().
 */
export async function resetReflectionRoomV11(): Promise<void> {
  store?.clear();
  prefsStore?.clear();
  await clearMotifSession();
}

/** Test-only: inject a client (and reset the store built on it). */
export function __setRRClientV11ForTests(next: RRClientV11 | null): void {
  client = next;
  store = null;
}

/** Test-only: inject a preferences client (and reset its store). */
export function __setPrefsClientForTests(next: PrefsClient | null): void {
  prefsClient = next;
  prefsStore = null;
}

/**
 * Subscribe to the shared snapshot. With `refreshOnMount`, fetches once when
 * the screen mounts, and again whenever the store is emptied while the
 * screen stays up (clear() on a session end), so it never sits on "loading"
 * with no request in flight.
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
  const idle =
    state.snapshot === null && !state.loading && state.error === null;
  const sawFirstRender = useRef(false);
  useEffect(() => {
    // The mount fetch above covers the first render.
    if (!sawFirstRender.current) {
      sawFirstRender.current = true;
      return;
    }
    if (refreshOnMount && idle) {
      s.refresh().catch(() => undefined);
    }
  }, [idle, refreshOnMount, s]);
  const refresh = useCallback(() => s.refresh(), [s]);
  return { ...state, refresh };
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
