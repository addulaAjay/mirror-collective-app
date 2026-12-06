/**
 * useRRSnapshot: screens share one store; only the room's first screen
 * fetches on mount.
 */
import { act, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { __setRRClientV11ForTests, useRRSnapshot } from '../v11';
import { MockRRClientV11 } from '../v11/client';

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
