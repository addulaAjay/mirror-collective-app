/**
 * Echo Signature screen on the rr-1.1 snapshot store (handoff V1.1 §7, §9, §14).
 *
 * Runs against the fixture-backed MockRRClientV11, the same files the backend
 * contract tests use.
 */

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';
(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    useNavigation: () => ({ navigate: mockNavigate, goBack: mockGoBack }),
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

import ReflectionRoomEchoSignatureScreen from '@screens/reflectionRoom/ReflectionRoomEchoSignatureScreen';

import { __setRRClientV11ForTests } from '../v11';
import { MockRRClientV11, type MockScenario } from '../v11/client';
import type { RRClientV11 } from '../v11/client';

function useScenario(scenario: MockScenario): MockRRClientV11 {
  const client = new MockRRClientV11({ scenario, latencyMs: 0 });
  __setRRClientV11ForTests(client);
  return client;
}

async function renderScreen() {
  render(<ReflectionRoomEchoSignatureScreen />);
  await act(async () => {});
}

beforeEach(() => {
  mockNavigate.mockReset();
  mockGoBack.mockReset();
});

afterEach(() => __setRRClientV11ForTests(null));

describe('ReflectionRoomEchoSignatureScreen (rr-1.1)', () => {
  it('shows the loading state until the snapshot arrives', () => {
    useScenario('section6_rising_high');
    render(<ReflectionRoomEchoSignatureScreen />);
    expect(screen.getByText('YOUR ECHO SIGNATURE IS LOADING...')).toBeTruthy();
  });

  it('renders one card for the §6 snapshot with its line, and no practice CTA', async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    expect(screen.getByText('ECHO SIGNATURE')).toBeTruthy();
    expect(screen.getAllByTestId('rr-signature-card')).toHaveLength(1);
    expect(screen.getByText('OVERWHELM')).toBeTruthy();
    expect(screen.getByText('- Rising')).toBeTruthy();
    expect(
      screen.getByText(
        'Everything feels like too much at once—start with one breath.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/practice/i)).toBeNull();
  });

  it('renders at most three cards, in the backend ranking', async () => {
    useScenario('six_families');
    await renderScreen();
    const cards = screen.getAllByTestId('rr-signature-card');
    expect(cards).toHaveLength(3);
    expect(cards.map(c => c.props.accessibilityLabel.split(',')[0])).toEqual([
      'Grief',
      'Overwhelm',
      'Pressure',
    ]);
  });

  it('shows Building history for a first observation', async () => {
    useScenario('first_observation');
    await renderScreen();
    expect(screen.getByText('- Building history')).toBeTruthy();
  });

  it('OPEN ECHO MAP continues to the Map', async () => {
    useScenario('four_mixed');
    await renderScreen();
    fireEvent.press(screen.getByLabelText('Open Echo Map'));
    expect(mockNavigate).toHaveBeenCalledWith('ReflectionRoomEchoMap');
  });

  it('no evidence: first-use message and Open Mirror Chat (no message sent)', async () => {
    useScenario('insufficient_evidence');
    await renderScreen();
    expect(
      screen.getByText(
        'Your map is taking shape. Share a reflection to begin noticing patterns.',
      ),
    ).toBeTruthy();
    expect(screen.queryByTestId('rr-signature-card')).toBeNull();
    expect(screen.queryByLabelText('Open Echo Map')).toBeNull();
    fireEvent.press(screen.getByLabelText('Open Mirror Chat'));
    expect(mockNavigate).toHaveBeenCalledWith('MirrorChat');
  });

  it('stale: invites a new reflection', async () => {
    useScenario('stale');
    await renderScreen();
    expect(
      screen.getByText('Share a new reflection to refresh your map.'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Open Mirror Chat')).toBeTruthy();
  });

  it('no active families: describes the evidence, not the person', async () => {
    useScenario('no_active');
    await renderScreen();
    expect(
      screen.getByText(
        'No strong patterns to show from your recent reflections.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/quiet|calm/i)).toBeNull();
  });

  it('analysis pending: keeps the cards and says analysis is still running', async () => {
    useScenario('analysis_pending');
    await renderScreen();
    expect(screen.getAllByTestId('rr-signature-card')).toHaveLength(1);
    expect(
      screen.getByText('We’re still reading your latest reflection.'),
    ).toBeTruthy();
  });

  it('first fetch fails: error state, TRY AGAIN refetches', async () => {
    const getSnapshot = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementation(() =>
        new MockRRClientV11({ latencyMs: 0 }).getSnapshot(),
      );
    __setRRClientV11ForTests({ getSnapshot } as unknown as RRClientV11);
    await renderScreen();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();

    await act(async () => {
      fireEvent.press(screen.getByLabelText('Try again'));
    });
    expect(getSnapshot).toHaveBeenCalledTimes(2);
    expect(screen.getAllByTestId('rr-signature-card')).toHaveLength(1);
  });

  it('a failed refresh keeps the last snapshot and offers Retry', async () => {
    const good = new MockRRClientV11({ latencyMs: 0 });
    const getSnapshot = jest
      .fn()
      .mockImplementationOnce(() => good.getSnapshot())
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementation(() => good.getSnapshot());
    __setRRClientV11ForTests({ getSnapshot } as unknown as RRClientV11);
    await renderScreen();
    // A second mount (e.g. coming back from the Map) refetches and fails.
    await renderScreen();

    expect(screen.getAllByTestId('rr-signature-card').length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getAllByText('We couldn’t refresh your Echo Signature.').length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/^Showing patterns as of /).length,
    ).toBeGreaterThan(0);
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Retry')[0]);
    });
    expect(getSnapshot).toHaveBeenCalledTimes(3);
    expect(
      screen.queryByText('We couldn’t refresh your Echo Signature.'),
    ).toBeNull();
  });

  it('back arrow goes back', async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    fireEvent.press(screen.getByLabelText('Back'));
    expect(mockGoBack).toHaveBeenCalled();
  });
});
