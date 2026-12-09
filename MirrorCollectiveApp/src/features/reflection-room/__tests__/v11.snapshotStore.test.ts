/**
 * One shared snapshot for Signature, Map and Moment (handoff §9, §13, §14):
 * ignore out-of-order responses, keep the last good snapshot on failure.
 */
import firstObservation from '../v11/__fixtures__/first_observation.json';
import section6 from '../v11/__fixtures__/section6_rising_high.json';
import { SnapshotStore } from '../v11/snapshotStore';
import type { SnapshotV11 } from '../v11/types';

const older = firstObservation as SnapshotV11;
const newer = {
  ...(section6 as SnapshotV11),
  generated_at: '2026-09-28T12:05:00Z',
};

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('SnapshotStore', () => {
  it('stores a fetched snapshot with the time it was received', async () => {
    const store = new SnapshotStore(
      async () => older,
      () => 1000,
    );
    await store.refresh();
    const s = store.getState();
    expect(s.snapshot?.snapshot_id).toBe(older.snapshot_id);
    expect(s.receivedAt).toBe(1000);
    expect(s.loading).toBe(false);
    expect(s.error).toBeNull();
  });

  it('ignores a slower, earlier request that resolves last', async () => {
    const first = deferred<SnapshotV11>();
    const second = deferred<SnapshotV11>();
    const calls = [first, second];
    const store = new SnapshotStore(() => calls.shift()!.promise);

    const p1 = store.refresh();
    const p2 = store.refresh();
    second.resolve(newer);
    await p2;
    first.resolve(older);
    await p1;

    expect(store.getState().snapshot?.snapshot_id).toBe(newer.snapshot_id);
  });

  it('never replaces a snapshot with an older generated_at', async () => {
    const responses = [newer, older];
    const store = new SnapshotStore(async () => responses.shift()!);
    await store.refresh();
    await store.refresh();
    expect(store.getState().snapshot?.snapshot_id).toBe(newer.snapshot_id);
  });

  it('keeps the last good snapshot and timestamp when a refresh fails', async () => {
    let fail = false;
    let now = 1000;
    const store = new SnapshotStore(
      async () => {
        if (fail) throw new Error('offline');
        return older;
      },
      () => now,
    );
    await store.refresh();
    fail = true;
    now = 5000;
    await store.refresh();
    const s = store.getState();
    expect(s.snapshot?.snapshot_id).toBe(older.snapshot_id);
    expect(s.receivedAt).toBe(1000);
    expect(s.error).toBeInstanceOf(Error);
  });

  it('rejects an invalid payload as an error, not as data', async () => {
    const store = new SnapshotStore(
      async () => ({ loops: 'nope' } as unknown as SnapshotV11),
    );
    await store.refresh();
    expect(store.getState().snapshot).toBeNull();
    expect(store.getState().error).not.toBeNull();
  });

  it('notifies subscribers and stops after unsubscribe', async () => {
    const store = new SnapshotStore(async () => older);
    const seen: Array<boolean> = [];
    const unsubscribe = store.subscribe(s => seen.push(s.loading));
    await store.refresh();
    unsubscribe();
    await store.refresh();
    expect(seen).toEqual([true, false]);
  });

  it('clear() drops the snapshot', async () => {
    const store = new SnapshotStore(async () => older);
    await store.refresh();
    store.clear();
    expect(store.getState().snapshot).toBeNull();
  });

  // Account switch: a response for the previous account must never land.
  it('drops a response that was in flight when clear() ran', async () => {
    const d = deferred<SnapshotV11>();
    const store = new SnapshotStore(() => d.promise);
    const inFlight = store.refresh();
    store.clear();
    d.resolve(newer);
    await inFlight;
    expect(store.getState()).toEqual({
      snapshot: null,
      receivedAt: null,
      loading: false,
      error: null,
    });
  });

  it('drops a failure that was in flight when clear() ran', async () => {
    const d = deferred<SnapshotV11>();
    const store = new SnapshotStore(() => d.promise);
    const inFlight = store.refresh();
    store.clear();
    d.reject(new Error('401'));
    await inFlight;
    expect(store.getState().error).toBeNull();
    expect(store.getState().loading).toBe(false);
  });

  it('does not fetch after clear() until reopen() (old screens stay quiet)', async () => {
    const fetch = jest.fn(async () => older);
    const store = new SnapshotStore(fetch);
    await store.refresh();
    store.clear();
    expect(store.isClosed()).toBe(true);
    await store.refresh();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(store.getState().snapshot).toBeNull();
    expect(store.getState().loading).toBe(false);
  });

  it('applies a refresh started after clear() and reopen() (new session)', async () => {
    const store = new SnapshotStore(async () => older);
    await store.refresh();
    store.clear();
    store.reopen();
    await store.refresh();
    expect(store.getState().snapshot?.snapshot_id).toBe(older.snapshot_id);
  });
});
