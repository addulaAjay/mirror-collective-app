/**
 * Pledge Home renders each server phase from the __DEV__ fixtures
 * (Figma 8162:3159 / 755 / 1074 / 1395 plus the undesigned phases), and its
 * loading, error and feature-disabled paths.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import MirrorPledgeHomeScreen from '@screens/MirrorPledgeHomeScreen';

import { MockPledgeClient, PledgeApiError, type PledgeClient } from '../client';
import { HOME_COPY } from '../copy';
import { PLEDGE_STATE_FIXTURES, type PledgeFixtureName } from '../fixtures';
import { __setPledgeClientForTests } from '../index';

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
jest.mock('@react-navigation/native', () => {
  const ReactActual = jest.requireActual('react');
  return {
    useNavigation: () => ({ navigate: mockNavigate, replace: mockReplace }),
    useFocusEffect: (cb: () => void | (() => void)) =>
      ReactActual.useEffect(cb, [cb]),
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
jest.mock('@assets/pledge/golden-hand-heart.svg', () => 'GoldenHandHeartSvg');

async function renderWith(client: PledgeClient) {
  __setPledgeClientForTests(client);
  render(<MirrorPledgeHomeScreen />);
  await act(async () => {
    await Promise.resolve();
  });
}

const renderScenario = (scenario: PledgeFixtureName) =>
  renderWith(new MockPledgeClient({ scenario, latencyMs: 0 }));

const INTRO = HOME_COPY.body;

beforeEach(() => {
  jest.clearAllMocks();
});

afterAll(() => __setPledgeClientForTests(null));

describe('MirrorPledgeHomeScreen phases', () => {
  it('upcoming (8162:3159)', async () => {
    await renderScenario('upcoming');
    expect(screen.getByText('THE MIRROR PLEDGE')).toBeTruthy();
    expect(screen.getByTestId('pledge-illustration')).toBeTruthy();
    expect(screen.getByText(INTRO)).toBeTruthy();
    expect(screen.getByText(HOME_COPY.tagline)).toBeTruthy();
    expect(screen.getByText('Voting opens once per quarter.')).toBeTruthy();
    expect(screen.getByText('MAKE AN IMPACT')).toBeTruthy();
    // Notify opt-in is deferred to v1.1, so no dead "Click here" link ships.
    expect(screen.queryByText(/Click here/)).toBeNull();
  });

  it('voting open, not voted (8162:755)', async () => {
    await renderScenario('voting_open_not_voted');
    expect(screen.getByText(INTRO)).toBeTruthy();
    expect(screen.getByText('Voting has opened this quarter.')).toBeTruthy();
    fireEvent.press(screen.getByText('MAKE AN IMPACT'));
    expect(mockNavigate).toHaveBeenCalledWith('MirrorPledgeLedger');
  });

  it('voting open, voted (8162:1074)', async () => {
    await renderScenario('voting_open_voted');
    expect(screen.queryByText(INTRO)).toBeNull();
    expect(screen.getByText('Your vote has been counted.')).toBeTruthy();
    expect(
      screen.getByText('Thank you for voting for Women’s Cancer'),
    ).toBeTruthy();
    expect(
      screen.getByText(
        'Results will be shared after the voting window closes.',
      ),
    ).toBeTruthy();
    fireEvent.press(screen.getByText('SEE IMPACT'));
    expect(mockNavigate).toHaveBeenCalledWith('MirrorPledgeLedger');
  });

  it.each(['results_pending_donation', 'results_completed_donation'] as const)(
    'results (8162:1395): %s',
    async scenario => {
      await renderScenario(scenario);
      expect(
        screen.getByText('Voting has been closed for this cycle.'),
      ).toBeTruthy();
      expect(
        screen.getByText(
          'Animal’s Welfare has won this Quarter’s vote for cause!',
        ),
      ).toBeTruthy();
      // Home never shows an amount; the Ledger (A2) does.
      expect(screen.queryByText(/\$/)).toBeNull();
      fireEvent.press(screen.getByText('IMPACT IN MOTION'));
      expect(mockNavigate).toHaveBeenCalledWith('MirrorPledgeLedger');
    },
  );

  it('no cycle (undesigned, reuses 8162:3159)', async () => {
    await renderScenario('no_cycle');
    expect(screen.getByText(INTRO)).toBeTruthy();
    expect(screen.getByText('Voting opens once per quarter.')).toBeTruthy();
    expect(screen.getByText('MAKE AN IMPACT')).toBeTruthy();
  });

  it('voting open, not eligible (undesigned, reuses 8162:755)', async () => {
    await renderScenario('voting_open_not_eligible');
    expect(screen.getByText('Voting has opened this quarter.')).toBeTruthy();
    expect(screen.getByText(HOME_COPY.footerNotEligible)).toBeTruthy();
  });

  it('voting closed, unpublished (undesigned, reuses 8162:1395)', async () => {
    await renderScenario('voting_closed');
    expect(
      screen.getByText('Voting has been closed for this cycle.'),
    ).toBeTruthy();
    expect(screen.queryByText(/has won/)).toBeNull();
    expect(screen.getByText('SEE IMPACT')).toBeTruthy();
  });

  it('renders every fixture without placeholder copy', async () => {
    for (const name of Object.keys(PLEDGE_STATE_FIXTURES)) {
      await renderScenario(name as PledgeFixtureName);
      expect(screen.queryByText(/XYZ|\(insert|\$88K/)).toBeNull();
      screen.unmount();
    }
  });
});

describe('MirrorPledgeHomeScreen loading and errors', () => {
  it('shows a loader until the state arrives', async () => {
    let resolve: (v: unknown) => void = () => undefined;
    const client: PledgeClient = {
      getState: () =>
        new Promise(r => {
          resolve = r as (v: unknown) => void;
        }) as never,
      castVote: jest.fn(),
    };
    __setPledgeClientForTests(client);
    render(<MirrorPledgeHomeScreen />);
    expect(screen.getByTestId('pledge-home-loading')).toBeTruthy();
    expect(screen.queryByText('MAKE AN IMPACT')).toBeNull();
    const mock = new MockPledgeClient({ latencyMs: 0 });
    await act(async () => {
      resolve(await mock.getState());
    });
    expect(screen.queryByTestId('pledge-home-loading')).toBeNull();
    expect(screen.getByText('MAKE AN IMPACT')).toBeTruthy();
  });

  it('shows an error with TRY AGAIN that refetches', async () => {
    const good = new MockPledgeClient({ latencyMs: 0 });
    const getState = jest
      .fn()
      .mockRejectedValueOnce(new PledgeApiError('network_error', 'offline'))
      .mockImplementation(() => good.getState());
    await renderWith({ getState, castVote: jest.fn() });
    expect(screen.getByText(HOME_COPY.loadError)).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByText('TRY AGAIN'));
    });
    expect(getState).toHaveBeenCalledTimes(2);
    expect(screen.getByText('MAKE AN IMPACT')).toBeTruthy();
  });

  it('falls back to Coming Soon when the server says the feature is off', async () => {
    const getState = jest
      .fn()
      .mockRejectedValue(new PledgeApiError('feature_disabled', 'off', 403));
    await renderWith({ getState, castVote: jest.fn() });
    expect(mockReplace).toHaveBeenCalledWith('TheMirrorPledge');
  });
});
