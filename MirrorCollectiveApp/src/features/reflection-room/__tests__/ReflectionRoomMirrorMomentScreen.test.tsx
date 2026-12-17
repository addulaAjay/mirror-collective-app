/**
 * Mirror Moment on the rr-1.1 snapshot store (handoff V1.1 §9–§14, §16
 * "Safety and retries"): tap an option → its practice opens → Done records
 * the completion and stays on the page → CONTINUE (shown once a practice was
 * completed this visit) opens Practice Complete. Practices repeat without
 * limit. Covers every unavailable reason, duplicate taps and timeouts.
 */

import {
  act,
  fireEvent,
  render,
  screen,
  within,
  type RenderResult,
} from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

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

import { RR_STATE_TOP_GAP } from '@features/reflection-room/components/layout';
import ReflectionRoomMirrorMomentScreen from '@screens/reflectionRoom/ReflectionRoomMirrorMomentScreen';
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import { __setPrefsClientForTests, __setRRClientV11ForTests } from '../v11';
import insufficientEvidence from '../v11/__fixtures__/insufficient_evidence.json';
import noActive from '../v11/__fixtures__/no_active.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import stale from '../v11/__fixtures__/stale.json';
import { RRApiErrorV11, type RRClientV11 } from '../v11/client';
import { mockPracticeFor } from '../v11/mockPractices';
import { COMPLETION_TIMEOUT_MS } from '../v11/practiceCompletion';
import { MockPrefsClient } from '../v11/preferences';
import { formatNextEligible } from '../v11/recommendPractice';
import type {
  CompletePracticeRequestV11,
  RecommendPracticeRequestV11,
  RecommendPracticeResponseV11,
} from '../v11/types';

const SIX_V2 = {
  ...sixFamilies,
  snapshot_id: 'snap_six_v2',
  generated_at: '2026-09-28T13:00:00Z',
};

function recFor(
  req: RecommendPracticeRequestV11,
): RecommendPracticeResponseV11 {
  return {
    recommendation_id: `rec_${req.loop_family}`,
    snapshot_id: req.snapshot_id,
    loop_family: req.loop_family,
    trend_state: req.trend_state,
    config_version: 'rr-1.1',
    practice: mockPracticeFor(req.loop_family, req.trend_state),
  };
}

interface Fake {
  getSnapshot: jest.Mock;
  recommendPractice: jest.Mock;
  completePractice: jest.Mock;
}

function useClient(...snapshots: unknown[]): Fake {
  const getSnapshot = jest.fn();
  snapshots.forEach(s => getSnapshot.mockResolvedValueOnce(s));
  getSnapshot.mockResolvedValue(snapshots[snapshots.length - 1]);
  const fake: Fake = {
    getSnapshot,
    recommendPractice: jest.fn(async (req: RecommendPracticeRequestV11) =>
      recFor(req),
    ),
    completePractice: jest.fn(async (req: CompletePracticeRequestV11) => ({
      completion_id: `cmp_${req.completion_event_id}`,
      completed_at: '2026-12-06T10:00:00Z',
    })),
  };
  __setRRClientV11ForTests(fake as unknown as RRClientV11);
  return fake;
}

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

async function renderScreen(): Promise<RenderResult> {
  const r = render(<ReflectionRoomMirrorMomentScreen />);
  await act(async () => {});
  return r;
}

async function press(testIdOrLabel: { id?: string; label?: string }) {
  const el = testIdOrLabel.id
    ? screen.getByTestId(testIdOrLabel.id)
    : screen.getByLabelText(testIdOrLabel.label!);
  await act(async () => {
    fireEvent.press(el);
  });
}

const options = () => screen.getAllByTestId(/^rr-moment-option-/);
const continueButton = () => screen.getByTestId('rr-moment-continue');
const scrim = () => screen.getByTestId('rr-practice-scrim');
const closePractice = () => press({ id: 'rr-practice-scrim' });
/** Tapping an option fetches and opens its practice right away. */
const tapOption = (label: string) => press({ label });
const tapContinue = () => press({ id: 'rr-moment-continue' });
const tapDone = () => press({ id: 'rr-practice-done' });
const completeNavs = () =>
  mockNavigate.mock.calls.filter(
    c => c[0] === 'ReflectionRoomPracticeComplete',
  );

async function openPractice(fake: Fake, label = 'Ease Pressure') {
  await renderScreen();
  await tapOption(label);
  expect(fake.recommendPractice).toHaveBeenCalled();
  expect(screen.getByTestId('rr-practice')).toBeTruthy();
}

/**
 * The mocked ScrollView is a host string with no ref methods; wrap it in a
 * class with a scrollTo spy so the screen's ref can call it.
 */
function withScrollToSpy(): { scrollTo: jest.Mock; restore: () => void } {
  const rn = jest.requireMock('react-native') as Record<string, unknown>;
  const Original = rn.ScrollView as React.ElementType;
  const scrollTo = jest.fn();
  class ScrollViewWithScrollTo extends React.Component<
    React.PropsWithChildren<Record<string, unknown>>
  > {
    scrollTo = scrollTo;
    render() {
      return <Original {...this.props} />;
    }
  }
  rn.ScrollView = ScrollViewWithScrollTo;
  return {
    scrollTo,
    restore: () => {
      rn.ScrollView = Original;
    },
  };
}

beforeEach(() => {
  mockNavigate.mockReset();
  mockGoBack.mockReset();
  __setPrefsClientForTests(new MockPrefsClient());
});

afterEach(() => {
  __setRRClientV11ForTests(null);
  __setPrefsClientForTests(null);
  jest.useRealTimers();
});

describe('Mirror Moment — selection', () => {
  it('shows the snapshot top three as action labels, in ranking order', async () => {
    useClient(sixFamilies);
    await renderScreen();
    expect(screen.getByText('MIRROR MOMENT')).toBeTruthy();
    expect(options().map(o => o.props.accessibilityLabel)).toEqual([
      'Soften Grief',
      'Ease Overwhelm',
      'Ease Pressure',
    ]);
    expect(screen.queryByLabelText('Reclaim Voice')).toBeNull();
  });

  // Figma 7869:4467 (no practice done yet) has no CONTINUE; 7128:7808 shows it.
  it('hides Continue on arrival and fetches nothing', async () => {
    const fake = useClient(sixFamilies);
    await renderScreen();
    expect(screen.queryByTestId('rr-moment-continue')).toBeNull();
    expect(screen.queryByText('CONTINUE')).toBeNull();
    expect(fake.recommendPractice).not.toHaveBeenCalled();
  });

  it('tapping an option opens that practice immediately (no Continue step)', async () => {
    const fake = useClient(sixFamilies);
    await renderScreen();
    await tapOption('Ease Overwhelm');
    expect(fake.recommendPractice).toHaveBeenCalledTimes(1);
    expect(fake.recommendPractice.mock.calls[0][0].loop_family).toBe(
      'overwhelm',
    );
    expect(
      within(screen.getByTestId('rr-practice')).getByText('Ease Overwhelm'),
    ).toBeTruthy();
    expect(
      screen.queryByTestId('rr-moment-continue', {
        includeHiddenElements: true,
      }),
    ).toBeNull();
  });

  it('marks the tapped option while its outcome is shown', async () => {
    const fake = useClient(sixFamilies);
    fake.recommendPractice.mockRejectedValueOnce(
      new RRApiErrorV11('no_eligible_practice', 'none'),
    );
    await renderScreen();
    await tapOption('Ease Overwhelm');
    const states = options().map(o => o.props.accessibilityState.selected);
    expect(states).toEqual([false, true, false]);
  });

  it('closing a practice without Done does not show Continue', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    await closePractice();
    expect(screen.queryByTestId('rr-moment-continue')).toBeNull();
  });

  it('Done stays on Mirror Moment and shows CONTINUE (7128:7808)', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    await tapDone();
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    expect(completeNavs()).toHaveLength(0);
    expect(continueButton().props.accessibilityState.disabled).toBe(false);
    // As in 7128:7808, no option is drawn selected next to CONTINUE.
    expect(options().map(o => o.props.accessibilityState.selected)).toEqual([
      false,
      false,
      false,
    ]);
    expect(options()).toHaveLength(3);
  });

  it('CONTINUE opens Practice Complete with the completion just saved', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    await tapDone();
    const req = fake.completePractice.mock.calls[0][0];
    await tapContinue();
    expect(completeNavs()).toEqual([
      [
        'ReflectionRoomPracticeComplete',
        { completionId: `cmp_${req.completion_event_id}` },
      ],
    ]);
  });

  it('practices repeat without limit; CONTINUE uses the latest completion', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake, 'Ease Pressure');
    await tapDone();
    await tapOption('Ease Pressure');
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
    await tapDone();
    await tapOption('Soften Grief');
    await tapDone();

    expect(fake.recommendPractice).toHaveBeenCalledTimes(3);
    expect(fake.completePractice).toHaveBeenCalledTimes(3);
    const keys = fake.recommendPractice.mock.calls.map(c => c[1]);
    expect(new Set(keys).size).toBe(3);
    const events = fake.completePractice.mock.calls.map(
      c => c[0].completion_event_id,
    );
    expect(new Set(events).size).toBe(3);
    expect(completeNavs()).toHaveLength(0);

    await tapContinue();
    expect(completeNavs()).toEqual([
      ['ReflectionRoomPracticeComplete', { completionId: `cmp_${events[2]}` }],
    ]);
  });

  it('scrolls Continue into view when it appears below the fold (SE)', async () => {
    const { scrollTo, restore } = withScrollToSpy();
    useClient(sixFamilies);
    await renderScreen();
    const scroll = screen.getByTestId('rr-moment-scroll');
    fireEvent(scroll, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 329, height: 560 } },
    });
    fireEvent(screen.getByTestId('rr-moment-choices'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 440, width: 329, height: 188 } },
    });
    await tapOption('Ease Overwhelm');
    await tapDone();
    fireEvent(screen.getByTestId('rr-moment-continue-slot'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 232, width: 155, height: 52 } },
    });
    // Continue bottom = 440 + 232 + 52 = 724; visible bottom = 560.
    expect(scrollTo).toHaveBeenCalledTimes(1);
    const { y, animated } = scrollTo.mock.calls[0][0];
    expect(animated).toBe(true);
    expect(y).toBeGreaterThanOrEqual(724 - 560);
    restore();
  });

  it('does not scroll when Continue is already on screen (16 Pro)', async () => {
    const { scrollTo, restore } = withScrollToSpy();
    useClient(sixFamilies);
    await renderScreen();
    const scroll = screen.getByTestId('rr-moment-scroll');
    fireEvent(scroll, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 353, height: 760 } },
    });
    fireEvent(screen.getByTestId('rr-moment-choices'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 440, width: 353, height: 188 } },
    });
    await tapOption('Ease Overwhelm');
    await tapDone();
    fireEvent(screen.getByTestId('rr-moment-continue-slot'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 232, width: 155, height: 52 } },
    });
    expect(scrollTo).not.toHaveBeenCalled();
    restore();
  });

  it('puts the options in one shrink-wrapped column so every label shares one width', async () => {
    useClient(sixFamilies);
    await renderScreen();
    const column = screen.getByTestId('rr-moment-options');
    const style = StyleSheet.flatten(column.props.style);
    // Centred and as wide as the widest option; options stretch to it.
    expect(style.alignSelf).toBe('center');
    expect(style.alignItems).toBe('stretch');
    expect(style.maxWidth).toBe('100%');
    expect(options()).toHaveLength(3);
  });

  it('shows the no-evidence state with Open Mirror Chat and no options', async () => {
    useClient(insufficientEvidence);
    await renderScreen();
    expect(screen.queryAllByTestId(/^rr-moment-option-/)).toHaveLength(0);
    await press({ label: 'Open Mirror Chat' });
    expect(mockNavigate).toHaveBeenCalledWith('MirrorChat');
  });
});

describe('Mirror Moment — global states (§14)', () => {
  it('offline with nothing loaded yet says it is offline', async () => {
    const fake = useClient(sixFamilies);
    fake.getSnapshot.mockReset();
    fake.getSnapshot.mockRejectedValue(
      new RRApiErrorV11('network_error', 'offline'),
    );
    await renderScreen();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();
    expect(
      screen.getByText('You’re offline. Check your connection and try again.'),
    ).toBeTruthy();
  });

  it('stale shows the last-updated time', async () => {
    useClient(stale);
    await renderScreen();
    expect(screen.getByText(/^Last updated /)).toBeTruthy();
  });

  it('Private Mode hides the options until Reveal', async () => {
    const prefs = new MockPrefsClient({ private_mode: true });
    const beacon = jest.spyOn(prefs, 'sendRevealBeacon');
    __setPrefsClientForTests(prefs);
    useClient(sixFamilies);
    await renderScreen();
    expect(screen.queryAllByTestId(/^rr-moment-option-/)).toHaveLength(0);
    expect(screen.queryByLabelText('Ease Overwhelm')).toBeNull();
    expect(screen.queryByTestId('rr-moment-continue')).toBeNull();
    await press({ label: 'Reveal patterns' });
    expect(options()).toHaveLength(3);
    expect(beacon).toHaveBeenCalledWith('mirror_moment');
  });
});

describe('Mirror Moment — Private Mode while the flags are unknown (§14)', () => {
  it('hides the options until the flags say Private Mode is off', async () => {
    const prefs = deferredPrefs();
    useClient(sixFamilies);
    await renderScreen();
    expect(screen.getByText('PRIVATE MODE')).toBeTruthy();
    expect(screen.queryAllByTestId(/^rr-moment-option-/)).toHaveLength(0);
    expect(screen.queryByLabelText('Ease Overwhelm')).toBeNull();
    await act(async () => prefs.resolve(false));
    expect(screen.queryByText('PRIVATE MODE')).toBeNull();
    expect(options()).toHaveLength(3);
  });
});

describe('Mirror Moment — Private Mode during a practice (§14)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('re-masks on background, and Reveal resumes the same practice', async () => {
    const { AppState } = require('react-native');
    let appStateListener: ((s: string) => void) | null = null;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _: string,
      l: (s: string) => void,
    ) => {
      appStateListener = l;
      return { remove: jest.fn() };
    }) as never);
    __setPrefsClientForTests(new MockPrefsClient({ private_mode: true }));
    const fake = useClient(sixFamilies);
    await renderScreen();
    await press({ label: 'Reveal patterns' });
    await tapOption('Ease Pressure');
    expect(screen.getByTestId('rr-practice')).toBeTruthy();

    await act(async () => appStateListener?.('inactive'));
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    expect(screen.getByText('PRIVATE MODE')).toBeTruthy();

    await act(async () => appStateListener?.('active'));
    await press({ label: 'Reveal patterns' });
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
    expect(screen.getByText('Ease Pressure', { exact: true })).toBeTruthy();
    expect(fake.recommendPractice).toHaveBeenCalledTimes(1);
  });
});

describe('Mirror Moment — accessibility', () => {
  it('announces each option as a button that opens a practice, not a radio', async () => {
    useClient(sixFamilies);
    await renderScreen();
    for (const o of options()) {
      expect(o.props.accessibilityRole).toBe('button');
      expect(o.props.accessibilityHint).toBe('Opens the practice');
    }
    expect(
      screen.getByTestId('rr-moment-options').props.accessibilityRole,
    ).toBeUndefined();
  });

  it('hides the header and content from screen readers while the practice is open', async () => {
    const fake = useClient(sixFamilies);
    const bg = () =>
      screen.getByTestId('rr-moment-background', {
        includeHiddenElements: true,
      });
    await renderScreen();
    expect(bg().props.importantForAccessibility).toBe('auto');
    await tapOption('Ease Pressure');
    expect(fake.recommendPractice).toHaveBeenCalled();
    expect(bg().props.importantForAccessibility).toBe('no-hide-descendants');
    expect(bg().props.accessibilityElementsHidden).toBe(true);
    expect(
      screen.getByTestId('logo-header', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(screen.queryByTestId('logo-header')).toBeNull();
  });
});

describe('Mirror Moment — recommendation', () => {
  it('requests the selected family with its trend and the shown snapshot_id', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake, 'Ease Pressure');
    const [req, key] = fake.recommendPractice.mock.calls[0];
    expect(req).toEqual({
      snapshot_id: 'snap_six_families',
      loop_family: 'pressure',
      trend_state: 'rising',
      source_screen: 'mirror_moment',
    });
    expect(typeof key).toBe('string');
    expect(
      within(screen.getByTestId('rr-practice')).getByText('Ease Pressure'),
    ).toBeTruthy();
    expect(screen.getByText('Inhale for 4.')).toBeTruthy();
  });

  it('shows cooldown with the next eligible local time and keeps the options', async () => {
    const fake = useClient(sixFamilies);
    const next = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    fake.recommendPractice.mockRejectedValueOnce(
      new RRApiErrorV11('cooldown_active', 'cooldown', next),
    );
    await renderScreen();
    await tapOption('Soften Grief');

    const when = formatNextEligible(next, new Date());
    expect(
      screen.getByText(
        `This practice is resting until ${when}. You can choose another shift.`,
      ),
    ).toBeTruthy();
    expect(options()).toHaveLength(3);
    expect(screen.queryByTestId('rr-practice')).toBeNull();

    // Another option clears the message and opens its practice.
    await tapOption('Ease Overwhelm');
    expect(screen.queryByText(/resting until/)).toBeNull();
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
  });

  it('shows the no-eligible-practice message', async () => {
    const fake = useClient(sixFamilies);
    fake.recommendPractice.mockRejectedValueOnce(
      new RRApiErrorV11('no_eligible_practice', 'none'),
    );
    await renderScreen();
    await tapOption('Ease Pressure');
    expect(
      screen.getByText(
        'There’s no practice for this pattern right now. You can choose another shift.',
      ),
    ).toBeTruthy();
    expect(screen.queryByTestId('rr-practice')).toBeNull();
  });

  it('on stale_snapshot refreshes the snapshot, then retries on the new one with a new key', async () => {
    const fake = useClient(sixFamilies, SIX_V2);
    fake.recommendPractice.mockRejectedValueOnce(
      new RRApiErrorV11('stale_snapshot', 'stale'),
    );
    await renderScreen();
    await tapOption('Ease Pressure');

    expect(fake.getSnapshot).toHaveBeenCalledTimes(2);
    expect(
      screen.getByText('Your patterns just updated. Choose again.'),
    ).toBeTruthy();
    expect(screen.queryByTestId('rr-moment-continue')).toBeNull();

    await tapOption('Ease Pressure');
    const [first, firstKey] = fake.recommendPractice.mock.calls[0];
    const [second, secondKey] = fake.recommendPractice.mock.calls[1];
    expect(first.snapshot_id).toBe('snap_six_families');
    expect(second.snapshot_id).toBe('snap_six_v2');
    expect(secondKey).not.toBe(firstKey);
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
  });

  it('a retry after a failed request reuses the same idempotency key', async () => {
    const fake = useClient(sixFamilies);
    fake.recommendPractice.mockRejectedValueOnce(
      new RRApiErrorV11('network_error', 'offline'),
    );
    await renderScreen();
    await tapOption('Ease Pressure');
    expect(
      screen.getByText('We couldn’t load that practice. Tap it to try again.'),
    ).toBeTruthy();
    await tapOption('Ease Pressure');
    const keys = fake.recommendPractice.mock.calls.map(c => c[1]);
    expect(keys[1]).toBe(keys[0]);
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
  });
});

describe('Mirror Moment — practice and completion', () => {
  it('titles the practice with the chosen option, not the catalog title', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake, 'Ease Overwhelm');
    expect(screen.getByText('TWO MINUTE PRACTICE')).toBeTruthy();
    expect(
      within(screen.getByTestId('rr-practice')).getByText('Ease Overwhelm'),
    ).toBeTruthy();
    expect(
      screen.queryByText(mockPracticeFor('overwhelm', 'rising').title),
    ).toBeNull();
  });

  it('a scrim tap leaves without completing and stays on the options', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    await closePractice();
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    expect(fake.completePractice).not.toHaveBeenCalled();
    expect(options()).toHaveLength(3);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it('the VoiceOver escape gesture leaves without completing', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    await act(async () => {
      fireEvent(screen.getByTestId('rr-practice'), 'accessibilityEscape');
    });
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    expect(fake.completePractice).not.toHaveBeenCalled();
  });

  it('Android back leaves the practice, not the screen', async () => {
    const { BackHandler } = require('react-native');
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    const calls = (BackHandler.addEventListener as jest.Mock).mock.calls;
    const handler = calls[calls.length - 1][1] as () => boolean;
    let consumed = false;
    await act(async () => {
      consumed = handler();
    });
    expect(consumed).toBe(true);
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    expect(mockGoBack).not.toHaveBeenCalled();
    expect(fake.completePractice).not.toHaveBeenCalled();
  });

  it('Done completes once, refreshes the snapshot and stays on the options', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    await tapDone();

    expect(fake.completePractice).toHaveBeenCalledTimes(1);
    const req = fake.completePractice.mock.calls[0][0];
    expect(req).toMatchObject({
      recommendation_id: 'rec_pressure',
      snapshot_id: 'snap_six_families',
      practice_id: 'breath_4_6',
      source_screen: 'mirror_moment',
      // No helpful question in Figma: completions carry no vote.
      helpful: null,
    });
    expect(fake.getSnapshot).toHaveBeenCalledTimes(2);
    expect(completeNavs()).toHaveLength(0);
    // The refreshed snapshot is shown as the backend sent it; the app never
    // changes a score itself.
    expect(options().map(o => o.props.accessibilityLabel)).toEqual([
      'Soften Grief',
      'Ease Overwhelm',
      'Ease Pressure',
    ]);
  });

  it('a failed post-completion refresh never re-submits the saved completion (§13)', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    fake.getSnapshot.mockRejectedValue(new RRApiErrorV11('network_error', 'x'));
    await tapDone();
    await act(async () => {});

    expect(fake.getSnapshot).toHaveBeenCalledTimes(2);
    expect(fake.completePractice).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    // The last good snapshot stays on screen, with CONTINUE.
    expect(options()).toHaveLength(3);
    await tapContinue();
    expect(completeNavs()).toHaveLength(1);
  });

  it('after a failed save the retry resends the identical request', async () => {
    const fake = useClient(sixFamilies);
    fake.completePractice.mockRejectedValueOnce(
      new RRApiErrorV11('network_error', 'offline'),
    );
    await openPractice(fake);
    await tapDone();
    expect(screen.getByText(/couldn’t save your practice/)).toBeTruthy();

    await tapDone();
    expect(fake.completePractice).toHaveBeenCalledTimes(2);
    const [a, b] = fake.completePractice.mock.calls.map(c => c[0]);
    expect(b.helpful).toBeNull();
    expect(b).toEqual(a);
  });

  it('every cancel is blocked while the completion is saving', async () => {
    const fake = useClient(sixFamilies);
    let accept!: (v: unknown) => void;
    fake.completePractice.mockReturnValueOnce(
      new Promise(res => {
        accept = res;
      }),
    );
    await openPractice(fake);
    await tapDone();
    await closePractice();
    await act(async () => {
      fireEvent(screen.getByTestId('rr-practice'), 'accessibilityEscape');
    });
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
    expect(scrim()).toBeTruthy();
    await act(async () => {
      accept({ completion_id: 'cmp_1', completed_at: '2026-12-06T10:00:00Z' });
    });
  });

  it('a duplicate Done tap submits one completion; Continue navigates once', async () => {
    const fake = useClient(sixFamilies);
    let accept!: (v: unknown) => void;
    fake.completePractice.mockReturnValueOnce(
      new Promise(res => {
        accept = res;
      }),
    );
    await openPractice(fake);

    const done = screen.getByTestId('rr-practice-done');
    await act(async () => {
      fireEvent.press(done);
      fireEvent.press(done);
    });
    await act(async () => {
      accept({ completion_id: 'cmp_1', completed_at: '2026-12-06T10:00:00Z' });
    });

    expect(fake.completePractice).toHaveBeenCalledTimes(1);
    expect(completeNavs()).toHaveLength(0);
    await tapContinue();
    expect(completeNavs()).toEqual([
      ['ReflectionRoomPracticeComplete', { completionId: 'cmp_1' }],
    ]);
  });

  it('a timed-out completion shows no success, and the retry reuses the completion_event_id', async () => {
    const fake = useClient(sixFamilies);
    fake.completePractice.mockReturnValueOnce(new Promise(() => undefined));
    await openPractice(fake);

    jest.useFakeTimers();
    await act(async () => {
      fireEvent.press(screen.getByTestId('rr-practice-done'));
    });
    await act(async () => {
      jest.advanceTimersByTime(COMPLETION_TIMEOUT_MS);
    });
    jest.useRealTimers();

    expect(screen.getByText(/couldn’t save your practice/)).toBeTruthy();
    expect(screen.queryByTestId('rr-moment-continue')).toBeNull();

    await tapDone();
    const [a, b] = fake.completePractice.mock.calls.map(c => c[0]);
    expect(b.completion_event_id).toBe(a.completion_event_id);
    expect(b).toEqual(a);
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    await tapContinue();
    expect(mockNavigate).toHaveBeenCalledWith(
      'ReflectionRoomPracticeComplete',
      { completionId: `cmp_${a.completion_event_id}` },
    );
  });

  it('a new practice run after closing gets a new completion_event_id', async () => {
    const fake = useClient(sixFamilies);
    fake.completePractice
      .mockRejectedValueOnce(new RRApiErrorV11('network_error', 'offline'))
      .mockRejectedValueOnce(new RRApiErrorV11('network_error', 'offline'));
    await openPractice(fake);
    await tapDone();
    await closePractice();
    await tapOption('Ease Pressure');
    await tapDone();
    const [a, b] = fake.completePractice.mock.calls.map(c => c[0]);
    expect(b.completion_event_id).not.toBe(a.completion_event_id);
    expect(screen.queryByTestId('rr-moment-continue')).toBeNull();
  });
});

describe('Mirror Moment — B7 error codes', () => {
  it.each(['family_not_in_snapshot', 'trend_mismatch'] as const)(
    'on %s refreshes the snapshot and asks the user to choose again',
    async code => {
      const fake = useClient(sixFamilies, SIX_V2);
      fake.recommendPractice.mockRejectedValueOnce(
        new RRApiErrorV11(code, code),
      );
      await renderScreen();
      await tapOption('Ease Pressure');

      expect(fake.getSnapshot).toHaveBeenCalledTimes(2);
      expect(screen.getByText(/Your patterns just updated/)).toBeTruthy();
      expect(screen.queryByTestId('rr-practice')).toBeNull();
    },
  );

  it('an idempotency error shows the generic line and the next tap uses a new key', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const fake = useClient(sixFamilies);
    fake.recommendPractice.mockRejectedValueOnce(
      new RRApiErrorV11('idempotency_conflict', 'reused'),
    );
    await renderScreen();
    await tapOption('Ease Pressure');
    expect(screen.getByText(/couldn’t load that practice/)).toBeTruthy();

    await tapOption('Ease Pressure');
    const keys = fake.recommendPractice.mock.calls.map(c => c[1]);
    expect(keys[1]).not.toBe(keys[0]);
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
    warn.mockRestore();
  });

  it('recommendation_mismatch on Done closes the practice, refreshes and asks to choose again', async () => {
    const fake = useClient(sixFamilies, SIX_V2);
    fake.completePractice.mockRejectedValueOnce(
      new RRApiErrorV11('recommendation_mismatch', 'mismatch'),
    );
    await openPractice(fake);
    await tapDone();

    expect(screen.queryByTestId('rr-practice')).toBeNull();
    expect(fake.getSnapshot).toHaveBeenCalledTimes(2);
    expect(screen.getByText(/Your patterns just updated/)).toBeTruthy();
    expect(screen.queryByTestId('rr-moment-continue')).toBeNull();
    expect(completeNavs()).toHaveLength(0);

    // The next tap is a new attempt (new key) on the new snapshot.
    await tapOption('Ease Pressure');
    const [first, firstKey] = fake.recommendPractice.mock.calls[0];
    const [second, secondKey] = fake.recommendPractice.mock.calls[1];
    expect(second.snapshot_id).toBe('snap_six_v2');
    expect(first.snapshot_id).toBe('snap_six_families');
    expect(secondKey).not.toBe(firstKey);
  });

  it('recommendation_not_found on Done closes the practice and asks to choose again (no second practice)', async () => {
    const fake = useClient(sixFamilies, SIX_V2);
    fake.completePractice.mockRejectedValueOnce(
      new RRApiErrorV11('recommendation_not_found', 'expired'),
    );
    await openPractice(fake);
    await tapDone();

    // No new recommendation is fetched or opened on the user's behalf, so a
    // stale snapshot_id is never re-sent during recovery.
    expect(fake.recommendPractice).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    expect(fake.getSnapshot).toHaveBeenCalledTimes(2);
    expect(screen.getByText(/Your patterns just updated/)).toBeTruthy();
    expect(screen.queryByText(/couldn’t load that practice/)).toBeNull();
    expect(mockNavigate).not.toHaveBeenCalled();

    // The next tap is a new attempt (new key) on the refreshed snapshot.
    await tapOption('Ease Pressure');
    const [, firstKey] = fake.recommendPractice.mock.calls[0];
    const [second, secondKey] = fake.recommendPractice.mock.calls[1];
    expect(second.snapshot_id).toBe('snap_six_v2');
    expect(secondKey).not.toBe(firstKey);
  });
});

// Figma 7128:9225 / 7128:8894 have no Back · title · info row and start the
// message 180 below the header; the unframed states share the layout
// (deliberate exception, FIGMA_VS_HANDOFF #17).
describe('ReflectionRoomMirrorMomentScreen — state layouts drop the title row', () => {
  function stateScrollPad(): unknown {
    const sv = screen.getByTestId('rr-moment-state-scroll');
    return Object.assign({}, ...[sv.props.contentContainerStyle].flat(Infinity))
      .paddingTop;
  }
  function expectRowless(): void {
    expect(screen.queryByLabelText('Back')).toBeNull();
    expect(screen.queryByLabelText('About Mirror Moment')).toBeNull();
    expect(screen.queryByText('MIRROR MOMENT')).toBeNull();
  }

  it('loading: heading 180 below the header (7128:9225), no title row', () => {
    useClient(sixFamilies);
    render(<ReflectionRoomMirrorMomentScreen />);
    expect(screen.getByText('YOUR MIRROR MOMENT IS LOADING...')).toBeTruthy();
    expectRowless();
    expect(stateScrollPad()).toBe(RR_STATE_TOP_GAP);
  });

  it('loading keeps a screen-reader heading in a live region', () => {
    useClient(sixFamilies);
    render(<ReflectionRoomMirrorMomentScreen />);
    const heading = screen.getByText('YOUR MIRROR MOMENT IS LOADING...');
    expect(heading.props.accessibilityRole).toBe('header');
    expect(
      screen.getByTestId('rr-moment-loading').props.accessibilityLiveRegion,
    ).toBe('polite');
  });

  it('error: message 180 below the header (7128:8894), no title row', async () => {
    const fake = useClient(sixFamilies);
    fake.getSnapshot.mockReset();
    fake.getSnapshot.mockRejectedValue(new Error('boom'));
    await renderScreen();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();
    expectRowless();
    expect(stateScrollPad()).toBe(RR_STATE_TOP_GAP);
  });

  it.each([
    ['no evidence', insufficientEvidence],
    ['stale', stale],
    ['no active', noActive],
  ])('%s: message 180 below the header, no title row', async (_n, body) => {
    useClient(body);
    await renderScreen();
    expectRowless();
    expect(stateScrollPad()).toBe(RR_STATE_TOP_GAP);
  });

  it('no active keeps the handoff copy and OPEN MIRROR CHAT (no Figma frame)', async () => {
    useClient(noActive);
    await renderScreen();
    expect(screen.getByText('NO LOOPS FOUND')).toBeTruthy();
    expect(
      screen.getByText(
        'No strong patterns to show from your recent reflections.',
      ),
    ).toBeTruthy();
    expect(screen.queryByText('GO HOME')).toBeNull();
    expect(screen.getByLabelText('Open Mirror Chat')).toBeTruthy();
  });

  it('the options keep the title row', async () => {
    useClient(sixFamilies);
    await renderScreen();
    fireEvent.press(screen.getByLabelText('Back'));
    expect(mockGoBack).toHaveBeenCalled();
    expect(screen.getByLabelText('About Mirror Moment')).toBeTruthy();
  });
});

describe('Mirror Moment — large text', () => {
  it('caps font scaling on the title', async () => {
    useClient(sixFamilies);
    await renderScreen();
    expect(screen.getByText('MIRROR MOMENT').props.maxFontSizeMultiplier).toBe(
      MAX_FONT_SIZE_MULTIPLIER,
    );
  });
});

// Figma 7128:8142: the 24pt gold info icon, the same art as Landing and
// Today's Motif (one shared RRInfoIcon). The state layouts have no info icon.
describe('Mirror Moment — info icon', () => {
  it('options: uses the shared Reflection Room info icon', async () => {
    useClient(sixFamilies);
    await renderScreen();
    const info = screen.getByLabelText('About Mirror Moment');
    expect(within(info).getByTestId('rr-info-icon')).toBeTruthy();
  });
});
