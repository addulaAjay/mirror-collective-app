/**
 * Mirror Moment on the rr-1.1 snapshot store (handoff V1.1 §9–§14, §16
 * "Safety and retries"): select → Continue → practice overlay → Done →
 * completion, with every unavailable reason, duplicate taps and timeouts.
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

import ReflectionRoomMirrorMomentScreen from '@screens/reflectionRoom/ReflectionRoomMirrorMomentScreen';
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import { __setPrefsClientForTests, __setRRClientV11ForTests } from '../v11';
import insufficientEvidence from '../v11/__fixtures__/insufficient_evidence.json';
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
const selectFamily = (label: string) => press({ label });
const tapContinue = () => press({ id: 'rr-moment-continue' });
const tapDone = () => press({ id: 'rr-practice-done' });

async function openPractice(fake: Fake, label = 'Ease Pressure') {
  await renderScreen();
  await selectFamily(label);
  await tapContinue();
  expect(fake.recommendPractice).toHaveBeenCalled();
  expect(screen.getByTestId('rr-practice')).toBeTruthy();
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

  it('keeps Continue disabled until an option is chosen (unselected)', async () => {
    const fake = useClient(sixFamilies);
    await renderScreen();
    expect(continueButton().props.accessibilityState.disabled).toBe(true);
    await tapContinue();
    expect(fake.recommendPractice).not.toHaveBeenCalled();
  });

  it('marks one option selected and enables Continue (selected)', async () => {
    useClient(sixFamilies);
    await renderScreen();
    await selectFamily('Ease Overwhelm');
    const states = options().map(o => o.props.accessibilityState.selected);
    expect(states).toEqual([false, true, false]);
    expect(continueButton().props.accessibilityState.disabled).toBe(false);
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

  it('re-masks on background, and Reveal resumes the same practice with the helpful answer kept', async () => {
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
    await selectFamily('Ease Pressure');
    await tapContinue();
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
    await press({ id: 'rr-practice-helpful-yes' });

    await act(async () => appStateListener?.('inactive'));
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    expect(screen.getByText('PRIVATE MODE')).toBeTruthy();

    await act(async () => appStateListener?.('active'));
    await press({ label: 'Reveal patterns' });
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
    expect(screen.getByText('Try a 2-min reset')).toBeTruthy();
    expect(
      screen.getByTestId('rr-practice-helpful-yes').props.accessibilityState
        .selected,
    ).toBe(true);
    expect(fake.recommendPractice).toHaveBeenCalledTimes(1);
  });
});

describe('Mirror Moment — accessibility', () => {
  it('hides the header and content from screen readers while the practice is open', async () => {
    const fake = useClient(sixFamilies);
    const bg = () =>
      screen.getByTestId('rr-moment-background', {
        includeHiddenElements: true,
      });
    await renderScreen();
    expect(bg().props.importantForAccessibility).toBe('auto');
    await selectFamily('Ease Pressure');
    await tapContinue();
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
    expect(screen.getByText('Try a 2-min reset')).toBeTruthy();
    expect(screen.getByText('Inhale for 4.')).toBeTruthy();
    expect(screen.queryByText(/two minute/i)).toBeNull();
  });

  it('shows cooldown with the next eligible local time and keeps the options', async () => {
    const fake = useClient(sixFamilies);
    const next = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    fake.recommendPractice.mockRejectedValueOnce(
      new RRApiErrorV11('cooldown_active', 'cooldown', next),
    );
    await renderScreen();
    await selectFamily('Soften Grief');
    await tapContinue();

    const when = formatNextEligible(next, new Date());
    expect(
      screen.getByText(
        `This practice is resting until ${when}. You can choose another shift.`,
      ),
    ).toBeTruthy();
    expect(options()).toHaveLength(3);

    await selectFamily('Ease Overwhelm');
    expect(screen.queryByText(/resting until/)).toBeNull();
  });

  it('shows the no-eligible-practice message', async () => {
    const fake = useClient(sixFamilies);
    fake.recommendPractice.mockRejectedValueOnce(
      new RRApiErrorV11('no_eligible_practice', 'none'),
    );
    await renderScreen();
    await selectFamily('Ease Pressure');
    await tapContinue();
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
    await selectFamily('Ease Pressure');
    await tapContinue();

    expect(fake.getSnapshot).toHaveBeenCalledTimes(2);
    expect(screen.getByText(/Your patterns just updated/)).toBeTruthy();
    // Selection survives because pressure is still shown.
    expect(continueButton().props.accessibilityState.disabled).toBe(false);

    await tapContinue();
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
    await selectFamily('Ease Pressure');
    await tapContinue();
    expect(screen.getByText(/couldn’t load that practice/)).toBeTruthy();
    await tapContinue();
    const keys = fake.recommendPractice.mock.calls.map(c => c[1]);
    expect(keys[1]).toBe(keys[0]);
  });
});

describe('Mirror Moment — practice and completion', () => {
  it('Close leaves without completing and keeps the selection', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    await press({ id: 'rr-practice-close' });
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    expect(fake.completePractice).not.toHaveBeenCalled();
    expect(options()[2].props.accessibilityState.selected).toBe(true);
  });

  it('Done completes once, refreshes the snapshot and opens the completion screen', async () => {
    const fake = useClient(sixFamilies);
    await openPractice(fake);
    await press({ id: 'rr-practice-helpful-yes' });
    await tapDone();

    expect(fake.completePractice).toHaveBeenCalledTimes(1);
    const req = fake.completePractice.mock.calls[0][0];
    expect(req).toMatchObject({
      recommendation_id: 'rec_pressure',
      snapshot_id: 'snap_six_families',
      practice_id: 'breath_4_6',
      source_screen: 'mirror_moment',
      helpful: true,
    });
    expect(fake.getSnapshot).toHaveBeenCalledTimes(2);
    expect(mockNavigate).toHaveBeenCalledWith(
      'ReflectionRoomPracticeComplete',
      { completionId: `cmp_${req.completion_event_id}` },
    );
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
    expect(
      mockNavigate.mock.calls.filter(
        c => c[0] === 'ReflectionRoomPracticeComplete',
      ),
    ).toHaveLength(1);
    expect(screen.queryByTestId('rr-practice')).toBeNull();
    // The last good snapshot stays on screen.
    expect(options()).toHaveLength(3);
  });

  it('after a failed save Helpful is locked: the retry resends the original answer', async () => {
    const fake = useClient(sixFamilies);
    fake.completePractice.mockRejectedValueOnce(
      new RRApiErrorV11('network_error', 'offline'),
    );
    await openPractice(fake);
    await press({ id: 'rr-practice-helpful-yes' });
    await tapDone();
    expect(screen.getByText(/couldn’t save your practice/)).toBeTruthy();

    await press({ id: 'rr-practice-helpful-no' });
    expect(
      screen.getByTestId('rr-practice-helpful-yes').props.accessibilityState
        .selected,
    ).toBe(true);
    expect(
      screen.getByTestId('rr-practice-helpful-no').props.accessibilityState
        .selected,
    ).toBe(false);

    await tapDone();
    expect(fake.completePractice).toHaveBeenCalledTimes(2);
    const [a, b] = fake.completePractice.mock.calls.map(c => c[0]);
    expect(b.helpful).toBe(true);
    expect(b).toEqual(a);
  });

  it('Close is disabled while the completion is saving', async () => {
    const fake = useClient(sixFamilies);
    let accept!: (v: unknown) => void;
    fake.completePractice.mockReturnValueOnce(
      new Promise(res => {
        accept = res;
      }),
    );
    await openPractice(fake);
    await tapDone();
    const close = screen.getByTestId('rr-practice-close');
    expect(close.props.accessibilityState.disabled).toBe(true);
    await press({ id: 'rr-practice-close' });
    expect(screen.getByTestId('rr-practice')).toBeTruthy();
    await act(async () => {
      accept({ completion_id: 'cmp_1', completed_at: '2026-12-06T10:00:00Z' });
    });
  });

  it('a duplicate Done tap submits one completion and navigates once', async () => {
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
    expect(
      mockNavigate.mock.calls.filter(
        c => c[0] === 'ReflectionRoomPracticeComplete',
      ),
    ).toHaveLength(1);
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
    expect(mockNavigate).not.toHaveBeenCalledWith(
      'ReflectionRoomPracticeComplete',
      expect.anything(),
    );

    await tapDone();
    const [a, b] = fake.completePractice.mock.calls.map(c => c[0]);
    expect(b.completion_event_id).toBe(a.completion_event_id);
    expect(b).toEqual(a);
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
    await press({ id: 'rr-practice-close' });
    await tapContinue();
    await tapDone();
    const [a, b] = fake.completePractice.mock.calls.map(c => c[0]);
    expect(b.completion_event_id).not.toBe(a.completion_event_id);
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
      await selectFamily('Ease Pressure');
      await tapContinue();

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
    await selectFamily('Ease Pressure');
    await tapContinue();
    expect(screen.getByText(/couldn’t load that practice/)).toBeTruthy();

    await tapContinue();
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
    expect(mockNavigate).not.toHaveBeenCalledWith(
      'ReflectionRoomPracticeComplete',
      expect.anything(),
    );

    // The next Continue is a new attempt (new key) on the new snapshot.
    await tapContinue();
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

    // The next Continue is a new attempt (new key) on the refreshed snapshot.
    await tapContinue();
    const [, firstKey] = fake.recommendPractice.mock.calls[0];
    const [second, secondKey] = fake.recommendPractice.mock.calls[1];
    expect(second.snapshot_id).toBe('snap_six_v2');
    expect(secondKey).not.toBe(firstKey);
  });
});

describe('ReflectionRoomMirrorMomentScreen — empty state keeps navigation', () => {
  it('no evidence: Back and the info icon are still offered', async () => {
    useClient(insufficientEvidence);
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
// Today's Motif (one shared RRInfoIcon), on both the options and state rows.
describe('Mirror Moment — info icon', () => {
  it('options: uses the shared Reflection Room info icon', async () => {
    useClient(sixFamilies);
    await renderScreen();
    const info = screen.getByLabelText('About Mirror Moment');
    expect(within(info).getByTestId('rr-info-icon')).toBeTruthy();
  });

  it('empty state: uses the shared Reflection Room info icon', async () => {
    useClient(insufficientEvidence);
    await renderScreen();
    const info = screen.getByLabelText('About Mirror Moment');
    expect(within(info).getByTestId('rr-info-icon')).toBeTruthy();
  });
});
