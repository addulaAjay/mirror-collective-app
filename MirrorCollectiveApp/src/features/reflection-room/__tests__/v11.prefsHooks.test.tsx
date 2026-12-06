/**
 * useReflectionRoomPrefs (real user flags + OS Reduce Motion) and
 * usePrivateReveal (handoff V1.1 §14: mask specifics until Reveal; clear the
 * revealed state on exit or background).
 */
import { act, render, screen } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, AppState, Text } from 'react-native';

import { useReflectionRoomPrefs } from '../state/useReflectionRoomPrefs';
import {
  __setPrefsClientForTests,
  getPreferencesStore,
  resetReflectionRoomV11,
} from '../v11';
import { MockPrefsClient } from '../v11/preferences';
import { usePrivateReveal, useRoomPrivacy } from '../v11/usePrivateReveal';

let mockFocusCleanup: (() => void) | undefined;
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (cb: () => void | (() => void)) => {
    const { useEffect } = require('react');
    useEffect(() => {
      const cleanup = cb();
      mockFocusCleanup = typeof cleanup === 'function' ? cleanup : undefined;
      return cleanup;
    }, [cb]);
  },
}));

let osReduce = false;
let appStateListener: ((s: string) => void) | null = null;

beforeEach(() => {
  osReduce = false;
  appStateListener = null;
  mockFocusCleanup = undefined;
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockImplementation(() => Promise.resolve(osReduce));
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((
    _: string,
    l: (s: string) => void,
  ) => {
    appStateListener = l;
    return { remove: jest.fn() };
  }) as unknown as typeof AppState.addEventListener);
});

afterEach(() => {
  __setPrefsClientForTests(null);
  jest.restoreAllMocks();
});

function PrefsProbe() {
  const p = useReflectionRoomPrefs();
  return (
    <Text testID="prefs">
      {`motion:${p.reduced_motion} private:${p.private_mode}`}
    </Text>
  );
}

describe('useReflectionRoomPrefs', () => {
  it('reads the user flags from the backend', async () => {
    __setPrefsClientForTests(new MockPrefsClient({ private_mode: true }));
    render(<PrefsProbe />);
    await act(async () => {});
    expect(screen.getByTestId('prefs')).toHaveTextContent(
      'motion:false private:true',
    );
  });

  it('reduced motion is on when the user flag is on (OS off)', async () => {
    __setPrefsClientForTests(new MockPrefsClient({ reduced_motion: true }));
    render(<PrefsProbe />);
    await act(async () => {});
    expect(screen.getByTestId('prefs')).toHaveTextContent(
      'motion:true private:false',
    );
  });

  it('reduced motion is on when the OS asks for it (user flag off)', async () => {
    osReduce = true;
    __setPrefsClientForTests(new MockPrefsClient());
    render(<PrefsProbe />);
    await act(async () => {});
    expect(screen.getByTestId('prefs')).toHaveTextContent(
      'motion:true private:false',
    );
  });

  it('fails closed (Private Mode on) when the flags cannot be read', async () => {
    const client = new MockPrefsClient();
    jest.spyOn(client, 'getPreferences').mockRejectedValue(new Error('x'));
    __setPrefsClientForTests(client);
    render(<PrefsProbe />);
    await act(async () => {});
    expect(screen.getByTestId('prefs')).toHaveTextContent(
      'motion:false private:true',
    );
  });

  it('keeps Private Mode on and motion off while the flags load', async () => {
    const client = new MockPrefsClient();
    jest
      .spyOn(client, 'getPreferences')
      .mockImplementation(() => new Promise(() => undefined));
    __setPrefsClientForTests(client);
    render(<PrefsProbe />);
    await act(async () => {});
    expect(screen.getByTestId('prefs')).toHaveTextContent(
      'motion:true private:true',
    );
  });

  it('sign-out forgets the flags', async () => {
    __setPrefsClientForTests(new MockPrefsClient({ private_mode: true }));
    await getPreferencesStore().load();
    expect(getPreferencesStore().getState().prefs.private_mode).toBe(true);
    await resetReflectionRoomV11();
    expect(getPreferencesStore().getState().prefs.private_mode).toBe(false);
  });
});

function RevealProbe({ privateMode }: { privateMode: boolean }) {
  const { masked, reveal } = usePrivateReveal(privateMode);
  return (
    <Text testID="reveal" onPress={reveal}>
      {masked ? 'masked' : 'shown'}
    </Text>
  );
}

describe('usePrivateReveal', () => {
  it('shows everything when Private Mode is off', () => {
    render(<RevealProbe privateMode={false} />);
    expect(screen.getByTestId('reveal')).toHaveTextContent('shown');
  });

  it('masks until Reveal', () => {
    render(<RevealProbe privateMode />);
    expect(screen.getByTestId('reveal')).toHaveTextContent('masked');
    act(() => screen.getByTestId('reveal').props.onPress());
    expect(screen.getByTestId('reveal')).toHaveTextContent('shown');
  });

  it('masks again when the app goes to the background', () => {
    render(<RevealProbe privateMode />);
    act(() => screen.getByTestId('reveal').props.onPress());
    act(() => appStateListener?.('background'));
    expect(screen.getByTestId('reveal')).toHaveTextContent('masked');
  });

  it('masks again when the app becomes inactive (app switcher)', () => {
    render(<RevealProbe privateMode />);
    act(() => screen.getByTestId('reveal').props.onPress());
    act(() => appStateListener?.('inactive'));
    expect(screen.getByTestId('reveal')).toHaveTextContent('masked');
  });

  it('masks again when the screen loses focus', () => {
    render(<RevealProbe privateMode />);
    act(() => screen.getByTestId('reveal').props.onPress());
    act(() => mockFocusCleanup?.());
    expect(screen.getByTestId('reveal')).toHaveTextContent('masked');
  });
});

function RoomPrivacyProbe() {
  const { masked, reveal } = useRoomPrivacy('echo_signature');
  return (
    <Text testID="room" onPress={reveal}>
      {masked ? 'masked' : 'shown'}
    </Text>
  );
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useRoomPrivacy (fails closed, §14)', () => {
  it('is masked while the flags load, then shows when Private Mode is off', async () => {
    const client = new MockPrefsClient();
    const d = deferred<{
      no_breathwork: boolean;
      reduced_motion: boolean;
      private_mode: boolean;
    }>();
    jest.spyOn(client, 'getPreferences').mockReturnValue(d.promise);
    __setPrefsClientForTests(client);
    render(<RoomPrivacyProbe />);
    await act(async () => {});
    expect(screen.getByTestId('room')).toHaveTextContent('masked');
    await act(async () => {
      d.resolve({
        no_breathwork: false,
        reduced_motion: false,
        private_mode: false,
      });
    });
    expect(screen.getByTestId('room')).toHaveTextContent('shown');
  });

  it('stays masked after a failed read; Reveal shows and retries the read, with no beacon', async () => {
    const client = new MockPrefsClient();
    const get = jest
      .spyOn(client, 'getPreferences')
      .mockRejectedValue(new Error('x'));
    const beacon = jest.spyOn(client, 'sendRevealBeacon');
    __setPrefsClientForTests(client);
    render(<RoomPrivacyProbe />);
    await act(async () => {});
    expect(screen.getByTestId('room')).toHaveTextContent('masked');
    const callsBefore = get.mock.calls.length;
    await act(async () => {
      screen.getByTestId('room').props.onPress();
    });
    expect(screen.getByTestId('room')).toHaveTextContent('shown');
    expect(get.mock.calls.length).toBe(callsBefore + 1);
    expect(beacon).not.toHaveBeenCalled();
  });

  it('sends the beacon on Reveal when Private Mode is on', async () => {
    const client = new MockPrefsClient({ private_mode: true });
    const beacon = jest.spyOn(client, 'sendRevealBeacon');
    __setPrefsClientForTests(client);
    render(<RoomPrivacyProbe />);
    await act(async () => {});
    expect(screen.getByTestId('room')).toHaveTextContent('masked');
    await act(async () => {
      screen.getByTestId('room').props.onPress();
    });
    expect(beacon).toHaveBeenCalledWith('echo_signature');
  });
});
