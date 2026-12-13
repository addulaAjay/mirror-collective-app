/**
 * features.mirror_pledge_enabled is normalised like reflection_room_enabled:
 * only a literal `true` from the server enables it; missing reads as false.
 */
import { render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import {
  SubscriptionProvider,
  useSubscription,
} from '@context/SubscriptionContext';
import { subscriptionApiService } from '@services/api/subscriptionApi';

// A stable user: a new object per render would refetch forever.
const mockUser = { user: { id: 'u1' } };
jest.mock('@context/UserContext', () => ({
  useUser: () => mockUser,
}));
jest.mock('@services/api/subscriptionApi', () => ({
  subscriptionApiService: { getSubscriptionStatus: jest.fn() },
}));

const getStatus = subscriptionApiService.getSubscriptionStatus as jest.Mock;

function Probe() {
  const { features, loading } = useSubscription();
  return (
    <Text testID="probe">
      {loading ? 'loading' : String(features.mirror_pledge_enabled)}
    </Text>
  );
}

async function flagFor(features: unknown): Promise<string> {
  getStatus.mockResolvedValue({
    success: true,
    data: { tier: 'core', status: 'active', features },
  });
  const { getByTestId } = render(
    <SubscriptionProvider>
      <Probe />
    </SubscriptionProvider>,
  );
  await waitFor(() =>
    expect(getByTestId('probe').props.children).not.toBe('loading'),
  );
  return getByTestId('probe').props.children;
}

describe('mirror_pledge_enabled normalisation', () => {
  it('is true only when the server sends true', async () => {
    expect(await flagFor({ mirror_pledge_enabled: true })).toBe('true');
  });

  it.each([
    ['missing', {}],
    ['false', { mirror_pledge_enabled: false }],
    ['a string', { mirror_pledge_enabled: 'true' }],
    ['no features', undefined],
  ])('is false when %s', async (_l, features) => {
    expect(await flagFor(features)).toBe('false');
  });
});
