/**
 * Echo Signature screen on the rr-1.1 snapshot store (handoff V1.1 §7, §9, §14).
 *
 * Runs against the fixture-backed MockRRClientV11, the same files the backend
 * contract tests use.
 */

import {
  act,
  fireEvent,
  render,
  screen,
  type RenderResult,
} from '@testing-library/react-native';
import React from 'react';
import { ActivityIndicator, ScrollView } from 'react-native';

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
    // Always focused in these tests: run the focus effect like useEffect.
    useFocusEffect: (cb: () => void | (() => void)) =>
      require('react').useEffect(cb, [cb]),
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

import {
  RR_HEADER_GAP,
  RR_LOADING_TOP_GAP,
  RR_STATE_TOP_GAP,
} from '@features/reflection-room/components/layout';
import ReflectionRoomEchoSignatureScreen from '@screens/reflectionRoom/ReflectionRoomEchoSignatureScreen';
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import {
  __setPrefsClientForTests,
  __setRRClientV11ForTests,
  getSnapshotStore,
  resetReflectionRoomV11,
} from '../v11';
import analysisPending from '../v11/__fixtures__/analysis_pending.json';
import insufficientEvidence from '../v11/__fixtures__/insufficient_evidence.json';
import noActive from '../v11/__fixtures__/no_active.json';
import section6 from '../v11/__fixtures__/section6_rising_high.json';
import stale from '../v11/__fixtures__/stale.json';
import {
  MockRRClientV11,
  RRApiErrorV11,
  type MockScenario,
} from '../v11/client';
import type { RRClientV11 } from '../v11/client';
import { MockPrefsClient } from '../v11/preferences';

function useScenario(scenario: MockScenario): MockRRClientV11 {
  const client = new MockRRClientV11({ scenario, latencyMs: 0 });
  __setRRClientV11ForTests(client);
  return client;
}

async function renderScreen(): Promise<RenderResult> {
  const r = render(<ReflectionRoomEchoSignatureScreen />);
  await act(async () => {});
  return r;
}

function useSnapshots(...bodies: unknown[]): jest.Mock {
  const getSnapshot = jest.fn();
  bodies.forEach(b =>
    b instanceof Error
      ? getSnapshot.mockRejectedValueOnce(b)
      : getSnapshot.mockResolvedValueOnce(b),
  );
  __setRRClientV11ForTests({ getSnapshot } as unknown as RRClientV11);
  return getSnapshot;
}

const EMPTY_RESULT_COPY = [
  /No strong patterns/,
  /Share a reflection to begin/,
  /Share a new reflection to refresh/,
];

beforeEach(() => {
  mockNavigate.mockReset();
  mockGoBack.mockReset();
  __setPrefsClientForTests(new MockPrefsClient());
});

afterEach(() => {
  __setRRClientV11ForTests(null);
  __setPrefsClientForTests(null);
});

/** A prefs client whose GET /me/preferences resolves when the test says. */
function deferredPrefs(): { resolve: (privateMode: boolean) => void } {
  const prefs = new MockPrefsClient();
  let resolve!: (privateMode: boolean) => void;
  const pending = new Promise<boolean>(res => {
    resolve = res;
  });
  jest.spyOn(prefs, 'getPreferences').mockImplementation(async () => ({
    no_breathwork: false,
    reduced_motion: false,
    private_mode: await pending,
  }));
  __setPrefsClientForTests(prefs);
  return { resolve };
}

const OFFLINE = () => new RRApiErrorV11('network_error', 'offline');

describe('ReflectionRoomEchoSignatureScreen (rr-1.1)', () => {
  it('shows the loading state until the snapshot arrives', () => {
    useScenario('section6_rising_high');
    render(<ReflectionRoomEchoSignatureScreen />);
    expect(screen.getByText('YOUR ECHO SIGNATURE IS LOADING...')).toBeTruthy();
  });

  it('loading shows the four tuning icons 60pt below the heading (7128:7777), not a spinner', () => {
    useScenario('section6_rising_high');
    const { UNSAFE_queryAllByType } = render(
      <ReflectionRoomEchoSignatureScreen />,
    );
    expect(
      screen.getAllByTestId('rr-loading-icon', { includeHiddenElements: true }),
    ).toHaveLength(4);
    expect(UNSAFE_queryAllByType(ActivityIndicator)).toHaveLength(0);
    const block = screen.getByTestId('rr-signature-loading');
    const style = Object.assign({}, ...[block.props.style].flat(Infinity));
    expect(style.gap).toBe(60);
  });

  it('loading shows Figma 7128:7468 body and second paragraph', () => {
    useScenario('section6_rising_high');
    render(<ReflectionRoomEchoSignatureScreen />);
    expect(screen.getByText('Your reflection is taking shape.')).toBeTruthy();
    expect(
      screen.getByText(
        'You’ll enter your Reflection Room in a moment. This is where the Mirror begins to understand your patterns more clearly.',
      ),
    ).toBeTruthy();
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

  it('stale: shows when the map was last updated', async () => {
    useScenario('stale');
    await renderScreen();
    expect(screen.getByText(/^Last updated /)).toBeTruthy();
    // Nothing to retry: only a new reflection refreshes a stale map.
    expect(screen.queryByLabelText('Retry')).toBeNull();
    expect(stale.observed_through).toBeTruthy();
  });

  it('offline with nothing loaded yet: offline error with TRY AGAIN', async () => {
    useSnapshots(OFFLINE());
    await renderScreen();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();
    expect(
      screen.getByText('You’re offline. Check your connection and try again.'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Try again')).toBeTruthy();
  });

  it('offline after a good load: keeps the cards and says it is offline, with the time', async () => {
    useSnapshots(section6, OFFLINE());
    await renderScreen();
    await renderScreen();
    expect(screen.getAllByTestId('rr-signature-card').length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getAllByText('You’re offline. Showing your last saved patterns.')
        .length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/^Showing patterns as of /).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByLabelText('Retry').length).toBeGreaterThan(0);
  });

  describe('Private Mode (§14)', () => {
    beforeEach(() => {
      __setPrefsClientForTests(new MockPrefsClient({ private_mode: true }));
    });

    it('masks the cards until Reveal', async () => {
      const prefs = new MockPrefsClient({ private_mode: true });
      const beacon = jest.spyOn(prefs, 'sendRevealBeacon');
      __setPrefsClientForTests(prefs);
      useScenario('section6_rising_high');
      await renderScreen();

      expect(screen.queryByTestId('rr-signature-card')).toBeNull();
      expect(screen.queryByText('OVERWHELM')).toBeNull();
      expect(screen.queryByText(/too much at once/)).toBeNull();
      expect(screen.getByText('PRIVATE MODE')).toBeTruthy();

      await act(async () => {
        fireEvent.press(screen.getByLabelText('Reveal patterns'));
      });
      expect(screen.getAllByTestId('rr-signature-card')).toHaveLength(1);
      expect(beacon).toHaveBeenCalledWith('echo_signature');
    });

    it('stays masked while the flags are unknown, then shows once Private Mode is off', async () => {
      const prefs = deferredPrefs();
      useScenario('section6_rising_high');
      await renderScreen();
      expect(screen.getByText('PRIVATE MODE')).toBeTruthy();
      expect(screen.queryByTestId('rr-signature-card')).toBeNull();
      expect(screen.queryByText('OVERWHELM')).toBeNull();
      await act(async () => prefs.resolve(false));
      expect(screen.queryByText('PRIVATE MODE')).toBeNull();
      expect(screen.getAllByTestId('rr-signature-card')).toHaveLength(1);
    });

    it('stays masked when the flags cannot be read', async () => {
      const prefs = new MockPrefsClient();
      jest.spyOn(prefs, 'getPreferences').mockRejectedValue(new Error('x'));
      __setPrefsClientForTests(prefs);
      useScenario('section6_rising_high');
      await renderScreen();
      expect(screen.getByText('PRIVATE MODE')).toBeTruthy();
      expect(screen.queryByTestId('rr-signature-card')).toBeNull();
    });

    it('does not mask state messages that carry no specifics', async () => {
      useScenario('insufficient_evidence');
      await renderScreen();
      expect(screen.queryByText('PRIVATE MODE')).toBeNull();
      expect(screen.getByLabelText('Open Mirror Chat')).toBeTruthy();
    });
  });

  // Figma 7128:7137 wins over the handoff (Product, 2026-12-13).
  it('no active families: Figma none-found copy and GO HOME (7128:7137)', async () => {
    useScenario('no_active');
    await renderScreen();
    expect(screen.getByText('NO LOOPS FOUND')).toBeTruthy();
    expect(screen.getByText('All quiet for now.')).toBeTruthy();
    expect(
      screen.queryByText(
        'No strong patterns to show from your recent reflections.',
      ),
    ).toBeNull();
    expect(screen.queryByLabelText('Open Mirror Chat')).toBeNull();
    fireEvent.press(screen.getByLabelText('Go home'));
    expect(mockNavigate).toHaveBeenCalledWith('TalkToMirror');
    expect(screen.getByText('GO HOME')).toBeTruthy();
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

  it('after sign-out, the previous account’s cards never show (§14)', async () => {
    // Account A loads its patterns, then signs out; B's first fetch fails.
    useSnapshots(section6, new Error('401'));
    const a = await renderScreen();
    expect(screen.getAllByTestId('rr-signature-card')).toHaveLength(1);
    a.unmount();

    await act(async () => {
      await resetReflectionRoomV11();
    });
    expect(getSnapshotStore().getState().snapshot).toBeNull();

    await renderScreen();
    expect(screen.queryByTestId('rr-signature-card')).toBeNull();
    expect(screen.queryByText('OVERWHELM')).toBeNull();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();
  });

  it.each([
    ['insufficient_evidence', insufficientEvidence],
    ['no_active', noActive],
  ])(
    'pending analysis with no loops (%s): processing state, no empty-result claim',
    async (_name, fixture) => {
      useSnapshots({ ...(fixture as object), analysis_status: 'pending' });
      await renderScreen();
      expect(
        screen.getByText('We’re still reading your latest reflection.'),
      ).toBeTruthy();
      expect(screen.getByTestId('rr-signature-pending-retry')).toBeTruthy();
      // The pending variant keeps one line (no Figma second paragraph).
      expect(
        screen.queryByText(/You’ll enter your Reflection Room/),
      ).toBeNull();
      EMPTY_RESULT_COPY.forEach(re =>
        expect(screen.queryByText(re)).toBeNull(),
      );
      expect(screen.queryByLabelText('Open Mirror Chat')).toBeNull();
    },
  );

  it('failed analysis with no loops: error layout with Try again, no empty-result claim', async () => {
    const getSnapshot = useSnapshots(
      { ...insufficientEvidence, analysis_status: 'error' },
      section6,
    );
    await renderScreen();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();
    expect(
      screen.getByText('We couldn’t read your latest reflection yet.'),
    ).toBeTruthy();
    EMPTY_RESULT_COPY.forEach(re => expect(screen.queryByText(re)).toBeNull());
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Try again'));
    });
    expect(getSnapshot).toHaveBeenCalledTimes(2);
    expect(screen.getAllByTestId('rr-signature-card')).toHaveLength(1);
  });

  it('analysis pending notice offers Retry', async () => {
    useScenario('analysis_pending');
    await renderScreen();
    expect(screen.getByTestId('rr-signature-retry')).toBeTruthy();
  });

  describe('polling while analysis is pending', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const complete = {
      ...section6,
      snapshot_id: 'snap_after_extraction',
      generated_at: '2026-09-28T12:01:00Z',
      loops: [
        ...section6.loops,
        { ...section6.loops[0], loop_family: 'grief' },
      ],
    };

    async function advance(ms: number): Promise<void> {
      await act(async () => {
        jest.advanceTimersByTime(ms);
      });
    }

    it('swaps in the new cards once extraction completes', async () => {
      const getSnapshot = useSnapshots(analysisPending, complete);
      await renderScreen();
      expect(screen.getAllByTestId('rr-signature-card')).toHaveLength(1);
      expect(getSnapshot).toHaveBeenCalledTimes(1);

      await advance(4_999);
      expect(getSnapshot).toHaveBeenCalledTimes(1);
      await advance(1);
      expect(getSnapshot).toHaveBeenCalledTimes(2);
      expect(screen.getAllByTestId('rr-signature-card')).toHaveLength(2);
      expect(
        screen.queryByText('We’re still reading your latest reflection.'),
      ).toBeNull();

      // No longer pending: polling stops.
      await advance(60_000);
      expect(getSnapshot).toHaveBeenCalledTimes(2);
    });

    it('backs off 5s, 10s, 20s and then stops', async () => {
      const getSnapshot = jest.fn().mockResolvedValue(analysisPending);
      __setRRClientV11ForTests({ getSnapshot } as unknown as RRClientV11);
      await renderScreen();
      expect(getSnapshot).toHaveBeenCalledTimes(1);
      await advance(5_000);
      expect(getSnapshot).toHaveBeenCalledTimes(2);
      await advance(9_999);
      expect(getSnapshot).toHaveBeenCalledTimes(2);
      await advance(1);
      expect(getSnapshot).toHaveBeenCalledTimes(3);
      await advance(20_000);
      expect(getSnapshot).toHaveBeenCalledTimes(4);
      await advance(120_000);
      expect(getSnapshot).toHaveBeenCalledTimes(4);
    });

    it('stops polling when the screen unmounts', async () => {
      const getSnapshot = jest.fn().mockResolvedValue(analysisPending);
      __setRRClientV11ForTests({ getSnapshot } as unknown as RRClientV11);
      const r = await renderScreen();
      r.unmount();
      await advance(60_000);
      expect(getSnapshot).toHaveBeenCalledTimes(1);
    });
  });

  it('back arrow goes back', async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    fireEvent.press(screen.getByLabelText('Back'));
    expect(mockGoBack).toHaveBeenCalled();
  });

  // Dev-Master 7128:10394 / 7128:10402 (labelled "Info for echo map").
  it('the info icon opens the two Echo Signature pages', async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    fireEvent.press(screen.getByLabelText('About Echo Signature'));
    expect(screen.getByText('WHAT IS THE ECHO SIGNATURE?')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Next'));
    expect(screen.getByText('HOW TO READ ECHO SIGNATURE')).toBeTruthy();
  });
});

// Figma 7128:7468 / 7128:6806 / 7128:7137 have no Back · title · info row;
// the unframed states share the layout (deliberate exception,
// FIGMA_VS_HANDOFF #17). Home stays in the header.
describe('ReflectionRoomEchoSignatureScreen — state layouts drop the title row', () => {
  function stateScrollPad(): unknown {
    const [sv] = screen.UNSAFE_getAllByType(ScrollView);
    return Object.assign({}, ...[sv.props.contentContainerStyle].flat(Infinity))
      .paddingTop;
  }
  function expectRowless(): void {
    expect(screen.queryByLabelText('Back')).toBeNull();
    expect(screen.queryByLabelText('About Echo Signature')).toBeNull();
    expect(screen.queryByText('ECHO SIGNATURE')).toBeNull();
    expect(
      screen.queryByText('Recognize and implement any changes in your life.'),
    ).toBeNull();
  }

  it('loading: heading 85 below the header (7128:7468), no title row', () => {
    useScenario('section6_rising_high');
    render(<ReflectionRoomEchoSignatureScreen />);
    expectRowless();
    expect(stateScrollPad()).toBe(RR_LOADING_TOP_GAP);
  });

  it('loading keeps a screen-reader heading in a live region', () => {
    useScenario('section6_rising_high');
    render(<ReflectionRoomEchoSignatureScreen />);
    expect(
      screen.getByText('YOUR ECHO SIGNATURE IS LOADING...').props
        .accessibilityRole,
    ).toBe('header');
    expect(
      screen.getByTestId('rr-signature-loading').props.accessibilityLiveRegion,
    ).toBe('polite');
  });

  it('error: message 180 below the header (7128:6806), no title row', async () => {
    useSnapshots(OFFLINE());
    await renderScreen();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();
    expectRowless();
    expect(stateScrollPad()).toBe(RR_STATE_TOP_GAP);
  });

  it.each(['no_active', 'insufficient_evidence', 'stale'] as const)(
    '%s: message 180 below the header, no title row',
    async scenario => {
      useScenario(scenario);
      await renderScreen();
      expectRowless();
      expect(stateScrollPad()).toBe(RR_STATE_TOP_GAP);
    },
  );

  it('cards keep the title row', async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    expect(screen.getByLabelText('Back')).toBeTruthy();
    expect(screen.getByLabelText('About Echo Signature')).toBeTruthy();
    expect(screen.getByText('ECHO SIGNATURE')).toBeTruthy();
  });
});

// accessibilityViewIsModal is iOS-only: TalkBack needs the screen hidden.
describe('Echo Signature — accessibility', () => {
  const hidden = { includeHiddenElements: true };
  const bg = () => screen.getByTestId('rr-signature-background', hidden);

  it.each([['cards', 'section6_rising_high']] as const)(
    'hides the header and %s content from screen readers while the info is open',
    async (_state, scenario) => {
      useScenario(scenario);
      await renderScreen();
      expect(bg().props.importantForAccessibility).toBe('auto');
      fireEvent.press(screen.getByLabelText('About Echo Signature'));
      expect(bg().props.importantForAccessibility).toBe('no-hide-descendants');
      expect(bg().props.accessibilityElementsHidden).toBe(true);
      expect(screen.queryByTestId('logo-header')).toBeNull();
      expect(screen.getByTestId('logo-header', hidden)).toBeTruthy();
      expect(screen.queryByLabelText('Back')).toBeNull();
      // The overlay itself stays reachable; closing it restores the screen.
      fireEvent.press(screen.getByLabelText('Close'));
      expect(bg().props.importantForAccessibility).toBe('auto');
      expect(screen.getByLabelText('Back')).toBeTruthy();
    },
  );
});

describe('Echo Signature — layout', () => {
  it('puts the cards title row 40 below the Figma header frame (LogoHeader pad included)', async () => {
    useScenario('section6_rising_high');
    const { UNSAFE_getAllByType } = render(
      <ReflectionRoomEchoSignatureScreen />,
    );
    const pad = (): unknown[] =>
      UNSAFE_getAllByType(ScrollView).map(
        sv =>
          Object.assign({}, ...[sv.props.contentContainerStyle].flat(Infinity))
            .paddingTop,
      );
    expect(pad()).toEqual([RR_LOADING_TOP_GAP]);
    await renderScreen();
    expect(pad()).toContain(RR_HEADER_GAP);
  });
});

describe('Echo Signature — large text', () => {
  it('caps font scaling on the title and the loading heading', async () => {
    useScenario('section6_rising_high');
    render(<ReflectionRoomEchoSignatureScreen />);
    expect(
      screen.getByText('YOUR ECHO SIGNATURE IS LOADING...').props
        .maxFontSizeMultiplier,
    ).toBe(MAX_FONT_SIZE_MULTIPLIER);
    await renderScreen();
    expect(screen.getByText('ECHO SIGNATURE').props.maxFontSizeMultiplier).toBe(
      MAX_FONT_SIZE_MULTIPLIER,
    );
  });
});
