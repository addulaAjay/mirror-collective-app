/**
 * All Causes (8162:689) + vote confirm overlay (8162:2417): vote gating,
 * every POST response, no double submit, Idempotency-Key reuse for the same
 * attempt, and a /state refresh after the vote.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import MirrorPledgeCausesScreen from '@screens/MirrorPledgeCausesScreen';

import {
  MockPledgeClient,
  PledgeApiError,
  type MockVoteBehavior,
  type PledgeClient,
} from '../client';
import { CAUSES_COPY, VOTE_COPY } from '../copy';
import type { PledgeFixtureName } from '../fixtures';
import { __setPledgeClientForTests } from '../index';
import type { PledgeVoteResponse } from '../types';

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => {
  const ReactActual = jest.requireActual('react');
  return {
    useNavigation: () => ({
      navigate: mockNavigate,
      replace: mockReplace,
      goBack: mockGoBack,
    }),
    useFocusEffect: (cb: () => void) => ReactActual.useEffect(cb, [cb]),
  };
});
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

async function renderWith(client: PledgeClient) {
  __setPledgeClientForTests(client);
  render(<MirrorPledgeCausesScreen />);
  await flush();
}

function mockClient(
  opts: { scenario?: PledgeFixtureName; voteBehavior?: MockVoteBehavior } = {},
) {
  const client = new MockPledgeClient({ latencyMs: 0, ...opts });
  const castVote = jest.spyOn(client, 'castVote');
  const getState = jest.spyOn(client, 'getState');
  return { client, castVote, getState };
}

async function voteFor(index: number) {
  fireEvent.press(screen.getAllByText('VOTE FOR THIS CAUSE')[index]);
  fireEvent.press(screen.getByText('CONFIRM'));
  await flush();
}

beforeEach(() => jest.clearAllMocks());
afterAll(() => __setPledgeClientForTests(null));

describe('All Causes gating', () => {
  it('voting open + eligible + not voted: 3 cards with vote buttons', async () => {
    await renderWith(mockClient().client);
    expect(screen.getByText('THIS QUARTER’S VOTE IS OPEN')).toBeTruthy();
    expect(screen.getByText(CAUSES_COPY.subtitleOpen)).toBeTruthy();
    expect(screen.getAllByText('VOTE FOR THIS CAUSE')).toHaveLength(3);
    expect(screen.getAllByText('FEATURED NON PROFIT PARTNER')).toHaveLength(3);
    expect(screen.getByText('Best Friends Animal Society')).toBeTruthy();
    expect(screen.getByText(CAUSES_COPY.footer)).toBeTruthy();
  });

  it('voted: read-only, my vote marked', async () => {
    await renderWith(mockClient({ scenario: 'voting_open_voted' }).client);
    expect(screen.queryByText('VOTE FOR THIS CAUSE')).toBeNull();
    expect(screen.getAllByText(CAUSES_COPY.yourVote)).toHaveLength(1);
  });

  it('not eligible: read-only with the eligibility line', async () => {
    await renderWith(
      mockClient({ scenario: 'voting_open_not_eligible' }).client,
    );
    expect(screen.queryByText('VOTE FOR THIS CAUSE')).toBeNull();
    expect(
      screen.getByText(
        'Voting is open to members with an active subscription.',
      ),
    ).toBeTruthy();
  });

  it('voting closed: read-only', async () => {
    await renderWith(mockClient({ scenario: 'voting_closed' }).client);
    expect(screen.queryByText('VOTE FOR THIS CAUSE')).toBeNull();
  });
});

describe('Vote confirm overlay', () => {
  it('opens for the chosen cause and BACK closes it without voting', async () => {
    const { client, castVote } = mockClient();
    await renderWith(client);
    fireEvent.press(screen.getAllByText('VOTE FOR THIS CAUSE')[2]);
    expect(screen.getByText(VOTE_COPY.confirmQuestion)).toBeTruthy();
    expect(screen.getByText(VOTE_COPY.oncePerCycle)).toBeTruthy();
    expect(screen.getByTestId('pledge-confirm-cause').props.children).toBe(
      'Women’s Cancer',
    );
    fireEvent.press(screen.getByText('BACK'));
    expect(screen.queryByText(VOTE_COPY.confirmQuestion)).toBeNull();
    expect(castVote).not.toHaveBeenCalled();
  });

  it('201 → Vote confirmation and a /state refresh', async () => {
    const { client, castVote, getState } = mockClient();
    await renderWith(client);
    const loads = getState.mock.calls.length;
    await voteFor(1);
    expect(castVote).toHaveBeenCalledTimes(1);
    expect(castVote.mock.calls[0].slice(0, 2)).toEqual([
      '2027-Q1',
      'animal-welfare',
    ]);
    expect(getState.mock.calls.length).toBe(loads + 1);
    expect(mockReplace).toHaveBeenCalledWith('MirrorPledgeVoteConfirmation', {
      alreadyVotedFor: null,
    });
  });

  it('disables CONFIRM while submitting: one POST for many presses', async () => {
    let resolve: (v: PledgeVoteResponse) => void = () => undefined;
    const base = new MockPledgeClient({ latencyMs: 0 });
    const castVote = jest.fn(
      () =>
        new Promise<PledgeVoteResponse>(r => {
          resolve = r;
        }),
    );
    await renderWith({ getState: () => base.getState(), castVote });
    fireEvent.press(screen.getAllByText('VOTE FOR THIS CAUSE')[0]);
    fireEvent.press(screen.getByText('CONFIRM'));
    fireEvent.press(screen.getByText('CONFIRM'));
    fireEvent.press(screen.getByText('CONFIRM'));
    expect(castVote).toHaveBeenCalledTimes(1);
    expect(
      screen.getByTestId('pledge-confirm-submit').props.accessibilityState,
    ).toMatchObject({ disabled: true });
    await act(async () => {
      resolve({
        vote: { cause_id: 'mental-health', created_at: '2027-01-10T12:00:00Z' },
        created: true,
      });
      await Promise.resolve();
    });
    expect(mockReplace).toHaveBeenCalledWith('MirrorPledgeVoteConfirmation', {
      alreadyVotedFor: null,
    });
  });

  it('leaving mid-vote: no navigation when the answer arrives', async () => {
    let reject: (e: unknown) => void = () => undefined;
    const base = new MockPledgeClient({ latencyMs: 0 });
    const castVote = jest.fn(
      () =>
        new Promise<PledgeVoteResponse>((_r, rj) => {
          reject = rj;
        }),
    );
    await renderWith({ getState: () => base.getState(), castVote });
    fireEvent.press(screen.getAllByText('VOTE FOR THIS CAUSE')[0]);
    fireEvent.press(screen.getByText('CONFIRM'));
    screen.unmount();
    await act(async () => {
      reject(new PledgeApiError('network_error', 'down'));
      await Promise.resolve();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('409 already_voted (other cause) → confirmation naming the stored vote', async () => {
    await renderWith(mockClient({ voteBehavior: 'already_voted' }).client);
    await voteFor(1);
    expect(mockReplace).toHaveBeenCalledWith('MirrorPledgeVoteConfirmation', {
      alreadyVotedFor: 'Mental Health',
    });
  });

  it.each([
    'voting_closed',
    'voting_not_open',
    'not_eligible',
    'cycle_not_found',
    'invalid_cause',
  ] as const)(
    '%s → specific inline message, not the connection error',
    async code => {
      const { client, getState } = mockClient({ voteBehavior: code });
      await renderWith(client);
      const loads = getState.mock.calls.length;
      await voteFor(0);
      expect(screen.getByText(VOTE_COPY.rejected[code])).toBeTruthy();
      expect(screen.queryByText(VOTE_COPY.confirmQuestion)).toBeNull();
      expect(mockNavigate).not.toHaveBeenCalledWith(
        'MirrorPledgeVoteError',
        expect.anything(),
      );
      expect(mockReplace).not.toHaveBeenCalled();
      expect(getState.mock.calls.length).toBe(loads + 1);
    },
  );

  it('403 feature_disabled → Coming Soon', async () => {
    await renderWith(mockClient({ voteBehavior: 'feature_disabled' }).client);
    await voteFor(0);
    expect(mockReplace).toHaveBeenCalledWith('TheMirrorPledge');
  });

  it('network error → Error screen with the attempt; same cause reuses the key', async () => {
    const { client, castVote } = mockClient({ voteBehavior: 'network_error' });
    await renderWith(client);
    await voteFor(1);
    const key = castVote.mock.calls[0][2];
    expect(mockNavigate).toHaveBeenCalledWith('MirrorPledgeVoteError', {
      cycleId: '2027-Q1',
      causeId: 'animal-welfare',
      idempotencyKey: key,
      causeName: 'Animal’s Welfare',
    });
    await voteFor(1);
    expect(castVote.mock.calls[1][2]).toBe(key);
    await voteFor(2);
    expect(castVote.mock.calls[2][2]).not.toBe(key);
  });

  it('unknown error → Error screen too', async () => {
    const base = new MockPledgeClient({ latencyMs: 0 });
    await renderWith({
      getState: () => base.getState(),
      castVote: jest.fn().mockRejectedValue(new PledgeApiError('unknown', 'x')),
    });
    await voteFor(0);
    expect(mockNavigate).toHaveBeenCalledWith(
      'MirrorPledgeVoteError',
      expect.objectContaining({ causeId: 'mental-health' }),
    );
  });
});
