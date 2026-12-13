/**
 * Vote confirmation (8162:2034) and "Your vote didn't go through"
 * (8162:2048). TRY AGAIN re-sends the same attempt (same Idempotency-Key),
 * once per press while in flight.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import MirrorPledgeVoteConfirmationScreen from '@screens/MirrorPledgeVoteConfirmationScreen';
import MirrorPledgeVoteErrorScreen from '@screens/MirrorPledgeVoteErrorScreen';

import { MockPledgeClient, PledgeApiError, type PledgeClient } from '../client';
import { VOTE_COPY } from '../copy';
import { __setPledgeClientForTests } from '../index';
import type { PledgeVoteResponse } from '../types';

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
const mockRoute: { params: unknown } = { params: undefined };
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, replace: mockReplace }),
  useRoute: () => mockRoute,
}));
jest.mock('@components/BackgroundWrapper', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
  };
});
jest.mock('@components/LogoHeader', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: () => <View testID="logo-header" /> };
});

const flush = () =>
  act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });

const ATTEMPT = {
  cycleId: '2027-Q1',
  causeId: 'animal-welfare',
  idempotencyKey: '7f1d2c3b-0000-4000-8000-000000000001',
  causeName: 'Animal’s Welfare',
};

beforeEach(() => jest.clearAllMocks());
afterAll(() => __setPledgeClientForTests(null));

describe('MirrorPledgeVoteConfirmationScreen', () => {
  it('shows the Figma copy and GO HOME', () => {
    mockRoute.params = { alreadyVotedFor: null };
    render(<MirrorPledgeVoteConfirmationScreen />);
    expect(screen.getByText('THANK YOU!')).toBeTruthy();
    expect(screen.getByText('Your vote has been counted.')).toBeTruthy();
    expect(screen.getByText(VOTE_COPY.thanksBody)).toBeTruthy();
    expect(
      screen.getByText(
        'Results will be shared once voting closes at end of quarter.',
      ),
    ).toBeTruthy();
    fireEvent.press(screen.getByText('GO HOME'));
    expect(mockNavigate).toHaveBeenCalledWith('MirrorPledgeHome');
  });

  it('says so when the stored vote is a different cause', () => {
    mockRoute.params = { alreadyVotedFor: 'Mental Health' };
    render(<MirrorPledgeVoteConfirmationScreen />);
    expect(
      screen.getByText(VOTE_COPY.alreadyVotedFor('Mental Health')),
    ).toBeTruthy();
  });

  it('works without params', () => {
    mockRoute.params = undefined;
    render(<MirrorPledgeVoteConfirmationScreen />);
    expect(screen.getByText('THANK YOU!')).toBeTruthy();
  });
});

describe('MirrorPledgeVoteErrorScreen', () => {
  async function renderError(client: PledgeClient) {
    __setPledgeClientForTests(client);
    mockRoute.params = ATTEMPT;
    render(<MirrorPledgeVoteErrorScreen />);
    await flush();
  }

  it('shows the Figma copy; GO HOME goes to Pledge Home', async () => {
    await renderError(new MockPledgeClient({ latencyMs: 0 }));
    expect(screen.getByText('SORRY!')).toBeTruthy();
    expect(screen.getByText('Your vote didn’t go through.')).toBeTruthy();
    expect(screen.getByText(VOTE_COPY.interrupted)).toBeTruthy();
    fireEvent.press(screen.getByText('GO HOME'));
    expect(mockNavigate).toHaveBeenCalledWith('MirrorPledgeHome');
  });

  it('TRY AGAIN re-sends the same key once while in flight, then confirms', async () => {
    let resolve: (v: PledgeVoteResponse) => void = () => undefined;
    const castVote = jest.fn(
      () =>
        new Promise<PledgeVoteResponse>(r => {
          resolve = r;
        }),
    );
    await renderError({ getState: jest.fn(), castVote });
    fireEvent.press(screen.getByText('TRY AGAIN'));
    fireEvent.press(screen.getByText('TRY AGAIN'));
    expect(castVote).toHaveBeenCalledTimes(1);
    expect(castVote).toHaveBeenCalledWith(
      '2027-Q1',
      'animal-welfare',
      ATTEMPT.idempotencyKey,
    );
    expect(
      screen.getByTestId('pledge-vote-retry').props.accessibilityState,
    ).toMatchObject({ disabled: true });
    await act(async () => {
      resolve({
        vote: {
          cause_id: 'animal-welfare',
          created_at: '2027-01-10T12:00:00Z',
        },
        created: false,
      });
      await Promise.resolve();
    });
    expect(mockReplace).toHaveBeenCalledWith('MirrorPledgeVoteConfirmation', {
      alreadyVotedFor: null,
    });
  });

  it('still failing → stays, TRY AGAIN enabled, key unchanged', async () => {
    const castVote = jest
      .fn()
      .mockRejectedValue(new PledgeApiError('network_error', 'down'));
    await renderError({ getState: jest.fn(), castVote });
    fireEvent.press(screen.getByText('TRY AGAIN'));
    await flush();
    fireEvent.press(screen.getByText('TRY AGAIN'));
    await flush();
    expect(castVote).toHaveBeenCalledTimes(2);
    expect(castVote.mock.calls.map(c => c[2])).toEqual([
      ATTEMPT.idempotencyKey,
      ATTEMPT.idempotencyKey,
    ]);
    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByText(VOTE_COPY.interrupted)).toBeTruthy();
  });

  it('a rejection on retry shows its message and hides TRY AGAIN', async () => {
    await renderError(
      new MockPledgeClient({ latencyMs: 0, voteBehavior: 'voting_closed' }),
    );
    fireEvent.press(screen.getByText('TRY AGAIN'));
    await flush();
    expect(screen.getByText(VOTE_COPY.rejected.voting_closed)).toBeTruthy();
    expect(screen.queryByText(VOTE_COPY.interrupted)).toBeNull();
    expect(screen.queryByText('TRY AGAIN')).toBeNull();
  });

  it('already_voted on retry → confirmation naming the stored vote', async () => {
    await renderError(
      new MockPledgeClient({ latencyMs: 0, voteBehavior: 'already_voted' }),
    );
    fireEvent.press(screen.getByText('TRY AGAIN'));
    await flush();
    await flush();
    expect(mockReplace).toHaveBeenCalledWith('MirrorPledgeVoteConfirmation', {
      alreadyVotedFor: 'Mental Health',
    });
  });

  it('feature_disabled on retry → Coming Soon', async () => {
    await renderError(
      new MockPledgeClient({ latencyMs: 0, voteBehavior: 'feature_disabled' }),
    );
    fireEvent.press(screen.getByText('TRY AGAIN'));
    await flush();
    expect(mockReplace).toHaveBeenCalledWith('TheMirrorPledge');
  });
});
