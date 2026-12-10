/**
 * Quiz loading screen: the decorative icon stagger honours the user's
 * reduced-motion preference and the OS setting (handoff V1.1 §14).
 */
import { act, render, screen } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

const mockReplace = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ replace: mockReplace, navigate: jest.fn() }),
  // No answers: the screen routes back to the landing entry and submits nothing.
  useRoute: () => ({ params: {} }),
  useFocusEffect: jest.fn(),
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
  return {
    __esModule: true,
    default: ({ showHomeButton }: { showHomeButton?: boolean }) => (
      <View testID={showHomeButton ? 'logo-header-home' : 'logo-header'} />
    ),
  };
});

import ReflectionRoomLoadingScreen, {
  MOTION_WAIT_MS,
} from '@screens/reflectionRoom/ReflectionRoomLoadingScreen';

import { JourneyProvider } from '../state/JourneyContext';
import { __setPrefsClientForTests } from '../v11';
import { MockPrefsClient } from '../v11/preferences';

let osReduce = false;
let parallelSpy: jest.SpyInstance;

beforeEach(() => {
  osReduce = false;
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockImplementation(() => Promise.resolve(osReduce));
  parallelSpy = jest.spyOn(Animated, 'parallel');
  parallelSpy.mockClear();
});

afterEach(() => {
  __setPrefsClientForTests(null);
  jest.restoreAllMocks();
});

async function renderScreen(): Promise<void> {
  render(
    <JourneyProvider>
      <ReflectionRoomLoadingScreen />
    </JourneyProvider>,
  );
  await act(async () => {});
}

/** The outer stagger: one parallel() over every icon's sequence. */
function staggerStarted(): boolean {
  return parallelSpy.mock.calls.some(
    ([anims]) => Array.isArray(anims) && anims.length === 4,
  );
}

// Figma 7128:5621: the tuning header includes Home (handoff §9: Home exits
// without deleting data).
it('shows the Home button in the header', async () => {
  await renderScreen();
  expect(screen.getByTestId('logo-header-home')).toBeTruthy();
});

it('runs the icon stagger when motion is allowed', async () => {
  __setPrefsClientForTests(new MockPrefsClient());
  await renderScreen();
  expect(staggerStarted()).toBe(true);
});

it('skips it when the user’s reduced-motion preference is on', async () => {
  __setPrefsClientForTests(new MockPrefsClient({ reduced_motion: true }));
  await renderScreen();
  expect(staggerStarted()).toBe(false);
});

it('skips it when the OS Reduce Motion setting is on', async () => {
  osReduce = true;
  __setPrefsClientForTests(new MockPrefsClient());
  await renderScreen();
  expect(staggerStarted()).toBe(false);
});

it('shows the icons at once, unanimated, when the flags are slow to load', async () => {
  jest.useFakeTimers();
  try {
    const prefs = new MockPrefsClient();
    jest
      .spyOn(prefs, 'getPreferences')
      .mockImplementation(() => new Promise(() => undefined));
    __setPrefsClientForTests(prefs);
    await renderScreen();
    // Animated.Value is a mock (jest.setup): read what setValue was given.
    const opacitySets = () =>
      screen
        .getAllByTestId('rr-loading-icon', { includeHiddenElements: true })
        .map(icon => {
          const parts = icon.props.style as { opacity?: unknown }[];
          const value = parts.find(p => p && 'opacity' in p)?.opacity as {
            setValue: jest.Mock;
          };
          return value.setValue.mock.calls.map(c => c[0]);
        });
    expect(opacitySets()).toEqual([[], [], [], []]);
    await act(async () => {
      jest.advanceTimersByTime(MOTION_WAIT_MS);
    });
    expect(opacitySets()).toEqual([[1], [1], [1], [1]]);
    expect(staggerStarted()).toBe(false);
  } finally {
    jest.useRealTimers();
  }
});
