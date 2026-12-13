/**
 * Ledger screen: each variant from the __DEV__ fixtures, its CTA, the
 * load error / feature-disabled paths, and a refetch on focus so a vote
 * cast in All Causes shows as "vote counted" when the user comes back.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import MirrorPledgeLedgerScreen from '@screens/MirrorPledgeLedgerScreen';

import { MockPledgeClient, PledgeApiError, type PledgeClient } from '../client';
import { LEDGER_COPY } from '../copy';
import type { PledgeFixtureName } from '../fixtures';
import { __setPledgeClientForTests } from '../index';

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
const mockGoBack = jest.fn();
const mockFocus: { cb: (() => void) | null } = { cb: null };
jest.mock('@react-navigation/native', () => {
  const ReactActual = jest.requireActual('react');
  return {
    useNavigation: () => ({
      navigate: mockNavigate,
      replace: mockReplace,
      goBack: mockGoBack,
    }),
    useFocusEffect: (cb: () => void) => {
      mockFocus.cb = cb;
      ReactActual.useEffect(cb, [cb]);
    },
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
  });

async function renderWith(client: PledgeClient) {
  __setPledgeClientForTests(client);
  render(<MirrorPledgeLedgerScreen />);
  await flush();
}

const renderScenario = (scenario: PledgeFixtureName) =>
  renderWith(new MockPledgeClient({ scenario, latencyMs: 0 }));

beforeEach(() => {
  jest.clearAllMocks();
  mockFocus.cb = null;
});

afterAll(() => __setPledgeClientForTests(null));

describe('MirrorPledgeLedgerScreen variants', () => {
  it('voting open (8162:700): title, ring, impact copy, VIEW CAUSES', async () => {
    await renderScenario('voting_open_not_voted');
    expect(screen.getByText('THE MIRROR PLEDGE')).toBeTruthy();
    expect(screen.getByTestId('pledge-ring-large')).toBeTruthy();
    expect(screen.getByText('$0')).toBeTruthy();
    expect(screen.getByText(LEDGER_COPY.ringCaption)).toBeTruthy();
    expect(screen.getByText(LEDGER_COPY.impactBody)).toBeTruthy();
    expect(screen.queryByText(/Updated live/)).toBeNull();
    fireEvent.press(screen.getByText('VIEW CAUSES'));
    expect(mockNavigate).toHaveBeenCalledWith('MirrorPledgeCauses');
  });

  it('vote counted (8182:3562): small ring, voted cause card, BACK', async () => {
    await renderScenario('voting_open_voted');
    expect(screen.getByTestId('pledge-ring-small')).toBeTruthy();
    expect(screen.queryByText(LEDGER_COPY.ringCaption)).toBeNull();
    expect(
      screen.getByText('Your vote has been counted for this quarter'),
    ).toBeTruthy();
    expect(screen.getByText('Women’s Cancer')).toBeTruthy();
    expect(screen.getByText('FEATURED NON PROFIT PARTNER')).toBeTruthy();
    expect(screen.getByText('SHARE Cancer Support')).toBeTruthy();
    expect(screen.queryByText('VOTE FOR THIS CAUSE')).toBeNull();
    fireEvent.press(screen.getByText('BACK'));
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('no donation yet (8162:711): first cycle line, GO HOME', async () => {
    await renderScenario('upcoming');
    expect(
      screen.getByText('The first Mirror Pledge cycle begins in Q1\u00A02027.'),
    ).toBeTruthy();
    fireEvent.press(screen.getByText('GO HOME'));
    expect(mockNavigate).toHaveBeenCalledWith('MirrorPledgeHome');
  });

  it('after winning (8162:722), completed: winner, partner, status + amount', async () => {
    await renderScenario('results_completed_donation');
    expect(screen.getByText('$1.2K')).toBeTruthy();
    expect(
      screen.getByText(
        'Animal’s Welfare has won this Quarter’s vote for cause!',
      ),
    ).toBeTruthy();
    expect(screen.getByText('NON-PROFIT PARTNER')).toBeTruthy();
    expect(screen.getByText('Best Friends Animal Society')).toBeTruthy();
    expect(screen.getByText('DONATION STATUS')).toBeTruthy();
    expect(screen.getByText('Donation Sent · $1.2K')).toBeTruthy();
    expect(screen.getByText('GO HOME')).toBeTruthy();
  });

  it('after winning, pending: status Donation Pending, no amount', async () => {
    await renderScenario('results_pending_donation');
    expect(screen.getByText('Donation Pending')).toBeTruthy();
    expect(screen.queryByText(/Donation Sent/)).toBeNull();
  });

  it('voting closed (undesigned) renders the closed line', async () => {
    await renderScenario('voting_closed');
    expect(screen.getByText(LEDGER_COPY.votingClosed)).toBeTruthy();
  });
});

describe('MirrorPledgeLedgerScreen data paths', () => {
  it('refetches on focus: a vote cast elsewhere shows as counted', async () => {
    const client = new MockPledgeClient({ latencyMs: 0 });
    await renderWith(client);
    expect(screen.getByText('VIEW CAUSES')).toBeTruthy();
    await client.castVote('2027-Q1', 'women-cancer', 'k');
    await act(async () => {
      mockFocus.cb?.();
      await Promise.resolve();
    });
    expect(
      screen.getByText('Your vote has been counted for this quarter'),
    ).toBeTruthy();
  });

  it('load error → message and TRY AGAIN refetches', async () => {
    const good = new MockPledgeClient({ latencyMs: 0 });
    const getState = jest
      .fn()
      .mockRejectedValueOnce(new PledgeApiError('network_error', 'down'))
      .mockImplementation(() => good.getState());
    await renderWith({ getState, castVote: jest.fn() });
    expect(screen.getByText(LEDGER_COPY.loadError)).toBeTruthy();
    fireEvent.press(screen.getByText('TRY AGAIN'));
    await flush();
    expect(screen.getByText('VIEW CAUSES')).toBeTruthy();
  });

  it('feature_disabled → Coming Soon', async () => {
    await renderWith({
      getState: jest
        .fn()
        .mockRejectedValue(new PledgeApiError('feature_disabled', 'off', 403)),
      castVote: jest.fn(),
    });
    expect(mockReplace).toHaveBeenCalledWith('TheMirrorPledge');
  });
});
