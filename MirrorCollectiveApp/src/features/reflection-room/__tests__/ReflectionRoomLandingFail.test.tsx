/**
 * Landing fail state (Figma 7128:10048, FIGMA_VS_HANDOFF #16).
 *
 *  - The first unreadable-storage check shows RESULTS NOT AVAILABLE + TRY AGAIN.
 *  - TRY AGAIN re-checks: a session opens the room, none shows entry.
 *  - A second failure falls back to the entry screen (no retry loop).
 *  - Nothing applies after the screen unmounts.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { ScrollView } from 'react-native';

import ReflectionRoomLandingScreen from '@screens/reflectionRoom/ReflectionRoomLandingScreen';

import { LANDING } from '../copy/strings';
import { JourneyProvider } from '../state/JourneyContext';
import * as roomEntry from '../v11/roomEntry';
import type { RoomEntry } from '../v11/roomEntry';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';
(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockReplace = jest.fn();
const mockNavigation = {
  replace: mockReplace,
  navigate: jest.fn(),
  goBack: jest.fn(),
};

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const ReactActual = jest.requireActual('react');
  return {
    ...actual,
    useNavigation: () => mockNavigation,
    useRoute: () => ({ params: {} }),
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

const ROOM: RoomEntry = {
  kind: 'room',
  session: {
    id: 'motif_1',
    motif_id: 'spiral',
    motif_name: 'Spiral',
    why_text: 'Growth isn’t linear.',
    assigned_at: new Date(Date.now() - 60_000).toISOString(),
    expires_at: new Date(Date.now() + 60 * 60_000).toISOString(),
  },
};

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const storageError = () => new Error('storage unreadable');

function renderLanding() {
  return render(
    <JourneyProvider>
      <ReflectionRoomLandingScreen />
    </JourneyProvider>,
  );
}

const tryAgain = () => screen.getByLabelText('Try loading again');

let resolveSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  resolveSpy = jest.spyOn(roomEntry, 'resolveRoomEntry');
});

afterEach(() => {
  resolveSpy.mockRestore();
});

describe('Landing fail state', () => {
  it('shows the Figma fail state on the first failed check', async () => {
    resolveSpy.mockRejectedValueOnce(storageError());
    renderLanding();
    await act(async () => {});

    const title = screen.getByText(LANDING.failHeader);
    expect(title.props.accessibilityRole).toBe('header');
    expect(screen.getByText(LANDING.failBody)).toBeTruthy();
    expect(screen.getByText(LANDING.failRetry)).toBeTruthy();
    expect(tryAgain()).toBeTruthy();
    expect(screen.getByTestId('logo-header')).toBeTruthy();
    expect(screen.queryByText('START')).toBeNull();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('opens the room when TRY AGAIN finds a valid session', async () => {
    resolveSpy
      .mockRejectedValueOnce(storageError())
      .mockResolvedValueOnce(ROOM);
    renderLanding();
    await act(async () => {});

    await act(async () => {
      fireEvent.press(tryAgain());
    });
    expect(resolveSpy).toHaveBeenCalledTimes(2);
    expect(mockReplace).toHaveBeenCalledWith('ReflectionRoomCore');
  });

  it('shows the entry screen when TRY AGAIN finds no session', async () => {
    resolveSpy
      .mockRejectedValueOnce(storageError())
      .mockResolvedValueOnce({ kind: 'entry' });
    renderLanding();
    await act(async () => {});

    await act(async () => {
      fireEvent.press(tryAgain());
    });
    expect(screen.getByText('START')).toBeTruthy();
    expect(screen.queryByText(LANDING.failHeader)).toBeNull();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('falls back to the entry screen when TRY AGAIN fails too', async () => {
    resolveSpy
      .mockRejectedValueOnce(storageError())
      .mockRejectedValueOnce(storageError());
    renderLanding();
    await act(async () => {});

    await act(async () => {
      fireEvent.press(tryAgain());
    });
    expect(screen.getByText('START')).toBeTruthy();
    expect(screen.queryByText(LANDING.failHeader)).toBeNull();
    expect(resolveSpy).toHaveBeenCalledTimes(2);
  });

  it('disables TRY AGAIN while the retry runs', async () => {
    const retry = deferred<RoomEntry>();
    resolveSpy
      .mockRejectedValueOnce(storageError())
      .mockReturnValueOnce(retry.promise);
    renderLanding();
    await act(async () => {});

    expect(tryAgain().props.accessibilityState).toEqual({ disabled: false });
    await act(async () => {
      fireEvent.press(tryAgain());
    });
    expect(tryAgain().props.accessibilityState).toEqual({ disabled: true });
    fireEvent.press(tryAgain());
    expect(resolveSpy).toHaveBeenCalledTimes(2);

    await act(async () => {
      retry.resolve({ kind: 'entry' });
    });
    expect(screen.getByText('START')).toBeTruthy();
  });

  it('ignores a first check that settles after unmount', async () => {
    const first = deferred<RoomEntry>();
    resolveSpy.mockReturnValueOnce(first.promise);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = renderLanding();
    unmount();

    await act(async () => {
      first.resolve(ROOM);
    });
    expect(mockReplace).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('ignores a retry that settles after unmount', async () => {
    const retry = deferred<RoomEntry>();
    resolveSpy
      .mockRejectedValueOnce(storageError())
      .mockReturnValueOnce(retry.promise);
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = renderLanding();
    await act(async () => {});
    await act(async () => {
      fireEvent.press(tryAgain());
    });
    unmount();

    await act(async () => {
      retry.resolve(ROOM);
    });
    expect(mockReplace).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('shrinks the archway so TRY AGAIN fits a short viewport', async () => {
    resolveSpy.mockRejectedValueOnce(storageError());
    renderLanding();
    await act(async () => {});
    const flat = (style: unknown): Record<string, unknown> =>
      Array.isArray(style)
        ? Object.assign({}, ...style.map(flat))
        : ((style ?? {}) as Record<string, unknown>);
    const art = () =>
      flat(screen.getByTestId('rr-landing-fail-art').props.style).height;
    expect(art()).toBe(300);

    const scroll = screen.UNSAFE_getByType(ScrollView);
    act(() => {
      fireEvent(scroll, 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 576 } },
      });
      fireEvent(scroll, 'contentSizeChange', 375, 654);
    });
    expect(art()).toBe(222);
  });
});
