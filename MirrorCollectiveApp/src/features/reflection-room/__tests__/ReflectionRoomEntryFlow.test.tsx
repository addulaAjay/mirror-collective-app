/**
 * V1.1 entry flow (handoff §8–9):
 *  - Landing with a valid motif session opens the hub; without one, shows entry.
 *  - Hub (Figma 7128:9712): ECHO SIGNATURE / ECHO MAP / MIRROR MOMENT buttons,
 *    info icon opens the Reflection Room info pages; no Recalibrate.
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Modal, ScrollView } from 'react-native';

import ReflectionRoomCoreScreen from '@screens/reflectionRoom/ReflectionRoomCoreScreen';
import ReflectionRoomLandingScreen from '@screens/reflectionRoom/ReflectionRoomLandingScreen';

import { JourneyProvider } from '../state/JourneyContext';
import { saveMotifSession } from '../v11/motifSession';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';
(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockReplace = jest.fn();
const mockNavigate = jest.fn();
const mockNavigation = {
  replace: mockReplace,
  navigate: mockNavigate,
  goBack: jest.fn(),
};

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const ReactActual = jest.requireActual('react');
  return {
    ...actual,
    // Stable identity, like React Navigation's real hook.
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

const VALID = {
  id: 'motif_1',
  motif_id: 'spiral',
  motif_name: 'Spiral',
  why_text: 'Growth isn’t linear.',
  assigned_at: new Date(Date.now() - 60_000).toISOString(),
  expires_at: new Date(Date.now() + 60 * 60_000).toISOString(),
};

beforeEach(async () => {
  jest.clearAllMocks();
  const AsyncStorage = require('@react-native-async-storage/async-storage');
  await AsyncStorage.clear();
});

describe('Landing', () => {
  it('opens the hub when the motif session is still valid', async () => {
    await saveMotifSession(VALID);
    render(
      <JourneyProvider>
        <ReflectionRoomLandingScreen />
      </JourneyProvider>,
    );
    await act(async () => {});
    expect(mockReplace).toHaveBeenCalledWith('ReflectionRoomCore');
  });

  it('shows the entry screen when there is no valid session', async () => {
    await saveMotifSession({
      ...VALID,
      expires_at: new Date(Date.now() - 1000).toISOString(),
    });
    render(
      <JourneyProvider>
        <ReflectionRoomLandingScreen />
      </JourneyProvider>,
    );
    await act(async () => {});
    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByText('START')).toBeTruthy();
  });

  // User story (Dev-Master "User Story for RR"): "User lands on the
  // Reflection Room homepage. User can learn more about Reflection Room by
  // selecting the info icon that opens an overlay of information." The info
  // pages are never a first-run screen.
  it('shows first-time users the entry screen, with the info pages closed', async () => {
    render(
      <JourneyProvider>
        <ReflectionRoomLandingScreen />
      </JourneyProvider>,
    );
    await act(async () => {});
    expect(mockReplace).not.toHaveBeenCalled();
    expect(screen.getByText('START')).toBeTruthy();
    expect(screen.UNSAFE_getByType(Modal).props.visible).toBe(false);
  });

  it('opens the info pages only when the info icon is tapped', async () => {
    render(
      <JourneyProvider>
        <ReflectionRoomLandingScreen />
      </JourneyProvider>,
    );
    await act(async () => {});
    expect(screen.UNSAFE_getByType(Modal).props.visible).toBe(false);
    fireEvent.press(screen.getByLabelText('About Reflection Room'));
    expect(screen.UNSAFE_getByType(Modal).props.visible).toBe(true);
    expect(screen.getByText('A quick check-in with yourself.')).toBeTruthy();
  });
});

// Owner SE report: START was off-screen (below an unmarked scroll fold) and
// the REFLECTION ROOM title was clipped to one line ("REFLECTION ROO").
describe('Landing fits short screens', () => {
  const flat = (style: unknown): Record<string, unknown> =>
    Array.isArray(style)
      ? Object.assign({}, ...style.map(flat))
      : ((style ?? {}) as Record<string, unknown>);

  async function renderEntry() {
    render(
      <JourneyProvider>
        <ReflectionRoomLandingScreen />
      </JourneyProvider>,
    );
    await act(async () => {});
  }

  it('lets the two-line title grow instead of fixing the row height', async () => {
    await renderEntry();
    const row = flat(screen.getByTestId('rr-landing-title-row').props.style);
    expect(row.height).toBeUndefined();
    expect(row.minHeight).toBe(64);
  });

  it('caps OS text scaling on the title, body and START', async () => {
    await renderEntry();
    const { MAX_FONT_SIZE_MULTIPLIER } = require('@theme/fontScaling');
    ['REFLECTION ROOM', 'START'].forEach(label =>
      expect(screen.getByText(label).props.maxFontSizeMultiplier).toBe(
        MAX_FONT_SIZE_MULTIPLIER,
      ),
    );
    expect(
      screen.getByTestId('rr-landing-body').props.maxFontSizeMultiplier,
    ).toBe(MAX_FONT_SIZE_MULTIPLIER);
  });

  it('shrinks the archway so START fits a short viewport', async () => {
    await renderEntry();
    const art = () =>
      flat(screen.getByTestId('rr-landing-art').props.style).height;
    expect(art()).toBe(300);

    // No testID on the ScrollView: Maestro's synthesized swipes stop
    // scrolling an identified RCTScrollView on iOS.
    const scroll = screen.UNSAFE_getByType(ScrollView);
    act(() => {
      fireEvent(scroll, 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 571 } },
      });
      fireEvent(scroll, 'contentSizeChange', 375, 700);
    });
    expect(art()).toBe(171);
  });
});

describe('Hub', () => {
  function renderHub() {
    return render(
      <JourneyProvider>
        <ReflectionRoomCoreScreen />
      </JourneyProvider>,
    );
  }

  it('routes the three buttons', () => {
    renderHub();
    fireEvent.press(screen.getByText('ECHO SIGNATURE'));
    expect(mockNavigate).toHaveBeenLastCalledWith(
      'ReflectionRoomEchoSignature',
    );
    fireEvent.press(screen.getByText('ECHO MAP'));
    expect(mockNavigate).toHaveBeenLastCalledWith('ReflectionRoomEchoMap');
    fireEvent.press(screen.getByText('MIRROR MOMENT'));
    expect(mockNavigate).toHaveBeenLastCalledWith('ReflectionRoomMirrorMoment');
    expect(mockNavigate).toHaveBeenCalledTimes(3);
  });

  it('opens Echo Signature when the motif is tapped (Figma 7128:10043 → 7128:6439)', () => {
    renderHub();
    const motif = screen.getByTestId('rr-hub-motif');
    expect(motif.props.accessibilityRole).toBe('button');
    expect(motif.props.accessibilityLabel).toBe('Open Echo Signature');
    fireEvent.press(motif);
    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('ReflectionRoomEchoSignature');
  });

  it('keeps the motif free of a visible tap hint', () => {
    renderHub();
    expect(screen.queryByText(/Tap on motif/)).toBeNull();
  });

  it('dims the motif only while pressed', () => {
    renderHub();
    const { style } = screen.getByTestId('rr-hub-motif').props;
    const flat = (pressed: boolean) =>
      [style({ pressed })]
        .flat()
        .reduce(
          (acc: Record<string, unknown>, s) => ({ ...acc, ...(s || {}) }),
          {},
        );
    expect(flat(false).opacity).toBeUndefined();
    expect(flat(true).opacity).toBeLessThan(1);
  });

  it('has no Recalibrate button', () => {
    renderHub();
    expect(screen.queryByText('RECALIBRATE')).toBeNull();
    expect(screen.queryByTestId('rr-hub-recalibrate')).toBeNull();
  });

  it('opens the Reflection Room info pages from the info icon', () => {
    renderHub();
    expect(screen.UNSAFE_getByType(Modal).props.visible).toBe(false);
    fireEvent.press(screen.getByLabelText('About Reflection Room'));
    expect(screen.UNSAFE_getByType(Modal).props.visible).toBe(true);
    expect(screen.getByText('A quick check-in with yourself.')).toBeTruthy();
  });

  it('shows the subtitle', () => {
    renderHub();
    expect(screen.getByText('See it. Choose what comes next.')).toBeTruthy();
  });

  it('shows the 24h reset note', () => {
    renderHub();
    expect(
      screen.getByText(
        'Your Reflection Room results will be reset every 24 hours. You can retake the Reflection Room quiz to arrive at a new set of results depending on your emotional state.',
      ),
    ).toBeTruthy();
  });
});
