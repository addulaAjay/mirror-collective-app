/**
 * Echo Map screen on the rr-1.1 snapshot store (handoff V1.1 §7, §9, §14).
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
import { AccessibilityInfo, Animated } from 'react-native';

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

import ReflectionRoomEchoMapScreen from '@screens/reflectionRoom/ReflectionRoomEchoMapScreen';

import { __setRRClientV11ForTests, getSnapshotStore } from '../v11';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import { MockRRClientV11, type MockScenario } from '../v11/client';
import type { RRClientV11 } from '../v11/client';

function useScenario(scenario: MockScenario): void {
  __setRRClientV11ForTests(new MockRRClientV11({ scenario, latencyMs: 0 }));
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

async function renderScreen(): Promise<RenderResult> {
  const r = render(<ReflectionRoomEchoMapScreen />);
  await act(async () => {});
  return r;
}

function orbitLabels(): string[] {
  return screen
    .getAllByTestId('rr-map-orbit')
    .map(o => o.props.accessibilityLabel as string);
}

let reduceMotion = false;
let loopSpy: jest.SpyInstance;

beforeEach(() => {
  mockNavigate.mockReset();
  mockGoBack.mockReset();
  reduceMotion = false;
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockImplementation(() => Promise.resolve(reduceMotion));
  loopSpy = jest.spyOn(Animated, 'loop');
  loopSpy.mockClear();
});

afterEach(() => {
  __setRRClientV11ForTests(null);
  jest.restoreAllMocks();
});

describe('ReflectionRoomEchoMapScreen (rr-1.1)', () => {
  it('shows the loading state until the snapshot arrives', () => {
    useScenario('six_families');
    render(<ReflectionRoomEchoMapScreen />);
    expect(screen.getByText('YOUR ECHO MAP IS LOADING...')).toBeTruthy();
  });

  it('draws one orbit per active family, all six, in the backend ranking', async () => {
    useScenario('six_families');
    await renderScreen();
    expect(screen.getByText('ECHO MAP')).toBeTruthy();
    expect(orbitLabels()).toEqual([
      'Grief, Softening, high intensity',
      'Overwhelm, Rising, high intensity',
      'Pressure, Rising, high intensity',
      'Self-silencing, Steady, medium intensity',
      'Transition, Softening, medium intensity',
      'Agency, Building history, medium intensity',
    ]);
  });

  it('draws a single orbit for one family, with no placeholders', async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    expect(orbitLabels()).toEqual(['Overwhelm, Rising, high intensity']);
  });

  it('places stronger families closer to YOU', async () => {
    useScenario('six_families');
    await renderScreen();
    const radius = (i: number) =>
      Number(
        screen.getAllByTestId('rr-map-orbit')[i].props[
          'data-orbit-radius'
        ] as number,
      );
    // grief 0.75 vs agency 0.43
    expect(radius(0)).toBeLessThan(radius(5));
  });

  it('always shows a text legend for trend colour and distance', async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    const legend = screen.getByTestId('rr-map-legend');
    expect(legend).toBeTruthy();
    ['Rising', 'Steady', 'Softening', 'Building history'].forEach(t =>
      expect(screen.getByText(t)).toBeTruthy(),
    );
    expect(screen.getByText('Closer to YOU = stronger right now')).toBeTruthy();
  });

  it('opens the detail overlay with the same line as the Signature', async () => {
    useScenario('six_families');
    await renderScreen();
    const agency = sixFamilies.loops.find(l => l.loop_family === 'agency');
    fireEvent.press(
      screen.getByLabelText('Agency, Building history, medium intensity'),
    );
    expect(screen.getByText(agency?.reflection_line ?? '')).toBeTruthy();
    expect(screen.getByText('MEDIUM INTENSITY')).toBeTruthy();
    fireEvent.press(screen.getByText('click anywhere to continue'));
    expect(screen.queryByText('MEDIUM INTENSITY')).toBeNull();
  });

  it('continues to Mirror Moment', async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    fireEvent.press(screen.getByText('VIEW MIRROR MOMENT'));
    expect(mockNavigate).toHaveBeenCalledWith('ReflectionRoomMirrorMoment');
  });

  it('shows the no-evidence copy with Open Mirror Chat, and no orbits', async () => {
    useScenario('insufficient_evidence');
    await renderScreen();
    expect(
      screen.getByText(
        'Your map is taking shape. Share a reflection to begin noticing patterns.',
      ),
    ).toBeTruthy();
    expect(screen.queryAllByTestId('rr-map-orbit')).toHaveLength(0);
    fireEvent.press(screen.getByText('OPEN MIRROR CHAT'));
    expect(mockNavigate).toHaveBeenCalledWith('MirrorChat');
  });

  it('does not claim calm when nothing is active', async () => {
    useScenario('no_active');
    await renderScreen();
    expect(screen.queryByText(/All quiet/)).toBeNull();
    expect(
      screen.getByText(
        'No strong patterns to show from your recent reflections.',
      ),
    ).toBeTruthy();
  });

  it('shows the stale message', async () => {
    useScenario('stale');
    await renderScreen();
    expect(
      screen.getByText('Share a new reflection to refresh your map.'),
    ).toBeTruthy();
  });

  it('shows an error with TRY AGAIN when the first fetch fails', async () => {
    const getSnapshot = useSnapshots(new Error('offline'), sixFamilies);
    await renderScreen();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByText('TRY AGAIN'));
    });
    expect(getSnapshot).toHaveBeenCalledTimes(2);
    expect(screen.getAllByTestId('rr-map-orbit')).toHaveLength(6);
  });

  it('keeps the map and says so when a refresh fails', async () => {
    useSnapshots(sixFamilies, new Error('offline'));
    await renderScreen();
    await act(async () => {
      await getSnapshotStore()
        .refresh()
        .catch(() => undefined);
    });
    expect(screen.getAllByTestId('rr-map-orbit')).toHaveLength(6);
    expect(screen.getByText('We couldn’t refresh your Echo Map.')).toBeTruthy();
  });

  it('keeps the pending snapshot on screen with a notice', async () => {
    useScenario('analysis_pending');
    await renderScreen();
    expect(screen.getAllByTestId('rr-map-orbit')).toHaveLength(1);
    expect(
      screen.getByText('We’re still reading your latest reflection.'),
    ).toBeTruthy();
  });

  describe('10s pulse', () => {
    it('runs one shared 10-second pulse when motion is allowed', async () => {
      useScenario('six_families');
      await renderScreen();
      expect(loopSpy).toHaveBeenCalledTimes(1);
    });

    it('is off when Reduce Motion is on', async () => {
      reduceMotion = true;
      useScenario('six_families');
      await renderScreen();
      expect(loopSpy).not.toHaveBeenCalled();
    });

    it('stops when Reduce Motion is switched on while the map is open', async () => {
      let listener: ((on: boolean) => void) | undefined;
      jest
        .spyOn(AccessibilityInfo, 'addEventListener')
        .mockImplementation((_event, handler) => {
          listener = handler as unknown as (on: boolean) => void;
          return { remove: jest.fn() } as unknown as ReturnType<
            typeof AccessibilityInfo.addEventListener
          >;
        });
      useScenario('six_families');
      await renderScreen();
      const animation = loopSpy.mock.results[0]?.value as
        | Animated.CompositeAnimation
        | undefined;
      const stop = jest.spyOn(animation as Animated.CompositeAnimation, 'stop');
      await act(async () => listener?.(true));
      expect(stop).toHaveBeenCalled();
    });
  });
});
