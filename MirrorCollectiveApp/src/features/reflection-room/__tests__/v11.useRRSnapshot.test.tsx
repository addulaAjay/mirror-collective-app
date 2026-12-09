/**
 * useRRSnapshot: screens share one store; only the room's first screen
 * fetches on mount.
 */
import { act, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import {
  __setRRClientV11ForTests,
  getSnapshotStore,
  useRRSnapshot,
} from '../v11';
import section6 from '../v11/__fixtures__/section6_rising_high.json';
import { MockRRClientV11, type RRClientV11 } from '../v11/client';

function Probe({ id, fetch }: { id: string; fetch?: boolean }) {
  const { snapshot, loading } = useRRSnapshot({ refreshOnMount: fetch });
  return (
    <Text testID={id}>
      {loading ? 'loading' : snapshot?.loops[0]?.action_label ?? 'none'}
    </Text>
  );
}

afterEach(() => __setRRClientV11ForTests(null));

it('two screens read the same snapshot from one fetch', async () => {
  const mock = new MockRRClientV11({ latencyMs: 0 });
  const spy = jest.spyOn(mock, 'getSnapshot');
  __setRRClientV11ForTests(mock);

  render(
    <>
      <Probe id="signature" fetch />
      <Probe id="map" />
    </>,
  );
  await act(async () => {});

  expect(spy).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('signature')).toHaveTextContent('Ease Overwhelm');
  expect(screen.getByTestId('map')).toHaveTextContent('Ease Overwhelm');
});

it('a screen left up after clear() never refetches, so the old account cannot repopulate the store', async () => {
  const mock = new MockRRClientV11({ latencyMs: 0 });
  const spy = jest.spyOn(mock, 'getSnapshot');
  __setRRClientV11ForTests(mock);

  render(<Probe id="signature" fetch />);
  await act(async () => {});
  expect(spy).toHaveBeenCalledTimes(1);

  // Session ended (resetReflectionRoomV11) with the screen still mounted:
  // no fetch may start with the old token.
  await act(async () => {
    getSnapshotStore().clear();
  });
  await act(async () => {});

  expect(spy).toHaveBeenCalledTimes(1);
  expect(getSnapshotStore().getState().snapshot).toBeNull();
});

it('a pending old-session fetch never repopulates the store after clear()', async () => {
  let resolveOld!: (v: unknown) => void;
  const getSnapshot = jest.fn(
    () =>
      new Promise(res => {
        resolveOld = res;
      }),
  );
  __setRRClientV11ForTests({ getSnapshot } as unknown as RRClientV11);

  render(<Probe id="signature" fetch />);
  await act(async () => {});
  await act(async () => {
    getSnapshotStore().clear();
  });
  await act(async () => {
    resolveOld(section6);
  });
  expect(getSnapshotStore().getState().snapshot).toBeNull();
  expect(screen.getByTestId('signature')).toHaveTextContent('none');
  expect(getSnapshot).toHaveBeenCalledTimes(1);
});

it('a "no token" 401 that ends the session again makes no further fetch', async () => {
  // Mimics base.ts: the 401 emits session expiry, which clears the store.
  const getSnapshot = jest.fn(async () => {
    getSnapshotStore().clear();
    throw new Error('No authentication token');
  });
  __setRRClientV11ForTests({ getSnapshot } as unknown as RRClientV11);

  render(<Probe id="signature" fetch />);
  await act(async () => {});
  await act(async () => {});
  await act(async () => {});
  expect(getSnapshot).toHaveBeenCalledTimes(1);
});

it('a screen mounted in the next session reopens the store and fetches', async () => {
  const mock = new MockRRClientV11({ latencyMs: 0 });
  const spy = jest.spyOn(mock, 'getSnapshot');
  __setRRClientV11ForTests(mock);
  getSnapshotStore().clear();

  render(<Probe id="signature" fetch />);
  await act(async () => {});
  expect(spy).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('signature')).toHaveTextContent('Ease Overwhelm');
});

it('a screen that does not fetch on mount does not refetch an empty store', async () => {
  const mock = new MockRRClientV11({ latencyMs: 0 });
  const spy = jest.spyOn(mock, 'getSnapshot');
  __setRRClientV11ForTests(mock);

  render(<Probe id="map" />);
  await act(async () => {});
  expect(spy).not.toHaveBeenCalled();
});
