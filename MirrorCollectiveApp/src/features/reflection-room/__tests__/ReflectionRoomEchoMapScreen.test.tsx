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
  within,
  type RenderResult,
} from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, Animated, BackHandler } from 'react-native';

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

import {
  RR_HEADER_GAP,
  RR_STATE_TOP_GAP,
} from '@features/reflection-room/components/layout';
import ReflectionRoomEchoMapScreen from '@screens/reflectionRoom/ReflectionRoomEchoMapScreen';
import { borderWidth, fontFamily, fontSize, lineHeight, palette } from '@theme';
import { MAX_FONT_SIZE_MULTIPLIER } from '@theme/fontScaling';

import { mapIconBox, signatureIconXml } from '../components/loopIcons';
import { trendColor, trendNodeBorder } from '../components/trendColors';
import {
  __setPrefsClientForTests,
  __setRRClientV11ForTests,
  getSnapshotStore,
} from '../v11';
import fourMixed from '../v11/__fixtures__/four_mixed.json';
import insufficientEvidence from '../v11/__fixtures__/insufficient_evidence.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import {
  MockRRClientV11,
  RRApiErrorV11,
  type MockScenario,
} from '../v11/client';
import type { RRClientV11 } from '../v11/client';
import { nodeLabelFont } from '../v11/mapNodeLabel';
import { MockPrefsClient } from '../v11/preferences';
import { LOOP_FAMILIES } from '../v11/types';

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
  const r = render(<ReflectionRoomEchoMapScreen />);
  await act(async () => {});
  return r;
}

function orbitLabels(): string[] {
  return screen
    .getAllByTestId('rr-map-orbit')
    .map(o => o.props.accessibilityLabel as string);
}

type ViewStyle = {
  left: number;
  top: number;
  width: number;
  borderColor: string;
};

/** Merge a style array (StyleSheet.flatten is an identity in jest.setup). */
function flatten(style: unknown): Record<string, unknown> {
  if (Array.isArray(style)) {
    return style.reduce<Record<string, unknown>>(
      (acc, s) => ({ ...acc, ...flatten(s) }),
      {},
    );
  }
  return style && typeof style === 'object'
    ? (style as Record<string, unknown>)
    : {};
}

/** The node's resolved style (Pressable is a host string in these tests). */
function nodeStyle(label: string): ViewStyle {
  const style = screen.getByLabelText(label).props.style as
    | ((s: { pressed: boolean }) => unknown)
    | unknown;
  const resolved =
    typeof style === 'function' ? style({ pressed: false }) : style;
  return flatten(resolved) as unknown as ViewStyle;
}

interface SvgProps {
  r?: number;
  cx?: number;
  cy?: number;
  x1?: number;
  y1?: number;
  stroke?: string;
  strokeWidth?: number;
  strokeOpacity?: number;
  strokeDasharray?: string;
}

/** A decorative SVG element in the (a11y-hidden) map backdrop, by testID. */
function svgPart(testID: string): SvgProps {
  const [node] = screen.UNSAFE_root.findAll(
    n => (n.props as { testID?: string }).testID === testID,
  );
  return node.props as SvgProps;
}

const familyConnector = (family: string): SvgProps =>
  svgPart(`rr-map-connector-${family}`);

/** Figma's six fixed circles around YOU (7128:2749–2754), inner to outer. */
function circles(): SvgProps[] {
  return screen.UNSAFE_root.findAll(
    n => (n.props as { testID?: string }).testID === 'rr-map-circle',
  ).map(n => n.props as SvgProps);
}

/** Distance from YOU to where the family's connector leaves its circle. */
function attachedRadius(family: string): number {
  const [inner] = circles();
  const c = familyConnector(family);
  return Math.hypot(
    (c.x1 ?? 0) - (inner.cx ?? 0),
    (c.y1 ?? 0) - (inner.cy ?? 0),
  );
}

function snapshotWith(loops: readonly unknown[]): unknown {
  return { ...fourMixed, loops };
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
  __setPrefsClientForTests(new MockPrefsClient());
});

afterEach(() => {
  __setRRClientV11ForTests(null);
  __setPrefsClientForTests(null);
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
    // grief 0.75 → circle 72; agency 0.43 → circle 104 (Figma 345pt field
    // scaled to the column, so compare against the drawn circles). Strokes
    // are INSIDE, so a circle's nominal radius is its outer edge.
    const radii = circles().map(c => (c.r ?? 0) + (c.strokeWidth ?? 0) / 2);
    expect(attachedRadius('grief')).toBeCloseTo(radii[1], 3);
    expect(attachedRadius('agency')).toBeCloseTo(radii[3], 3);
  });

  it('colours each node and connector by trend; Building history is grey and dashed', async () => {
    useScenario('six_families');
    await renderScreen();
    const cases: [string, string, 'rising' | 'steady' | 'softening' | null][] =
      [
        ['Overwhelm, Rising, high intensity', 'overwhelm', 'rising'],
        [
          'Self-silencing, Steady, medium intensity',
          'self_silencing',
          'steady',
        ],
        ['Grief, Softening, high intensity', 'grief', 'softening'],
        ['Agency, Building history, medium intensity', 'agency', null],
      ];
    cases.forEach(([label, family, trend]) => {
      expect(nodeStyle(label).borderColor).toBe(trendNodeBorder(trend));
      expect(familyConnector(family).stroke).toBe(trendColor(trend));
    });
    // Two high-intensity families with different trends get different colours.
    expect(nodeStyle('Grief, Softening, high intensity').borderColor).not.toBe(
      nodeStyle('Overwhelm, Rising, high intensity').borderColor,
    );
    expect(familyConnector('agency').strokeDasharray).toBeTruthy();
    expect(familyConnector('pressure').strokeDasharray).toBeUndefined();
  });

  it('draws no per-pattern rings: the six fixed circles are the rings', async () => {
    useScenario('six_families');
    await renderScreen();
    const perFamily = screen.UNSAFE_root.findAll(n =>
      String((n.props as { testID?: string }).testID ?? '').startsWith(
        'rr-map-ring-',
      ),
    );
    expect(perFamily).toHaveLength(0);
    expect(circles()).toHaveLength(6);
  });

  it('draws 0.5pt connectors (Figma 7128:2758–2763)', async () => {
    useScenario('six_families');
    await renderScreen();
    for (const family of ['overwhelm', 'grief', 'agency']) {
      expect(familyConnector(family).strokeWidth).toBe(0.5);
    }
  });

  it('softens node borders like Figma (0.5pt) but keeps the trend colour', () => {
    expect(trendNodeBorder('rising')).toBe('rgba(197, 158, 95, 0.6)');
    expect(trendNodeBorder('softening')).toBe('rgba(85, 210, 222, 0.6)');
    const all = new Set(
      (['rising', 'steady', 'softening', null] as const).map(trendNodeBorder),
    );
    expect(all.size).toBe(4);
  });

  it('draws each node icon at its Figma size, cropped to the glyph', async () => {
    useScenario('six_families');
    await renderScreen();
    const nodeSize = nodeStyle('Overwhelm, Rising, high intensity').width;
    const k = nodeSize / 100;
    const icons = screen.UNSAFE_root.findAll(
      n =>
        (n.type as unknown) === 'SvgXml' &&
        (n.props as { xml?: string }).xml === signatureIconXml('overwhelm'),
    );
    expect(icons).toHaveLength(1);
    expect(icons[0].props.width).toBeCloseTo(40 * k, 5);
    expect(icons[0].props.height).toBeCloseTo(61 * k, 5);
    expect(mapIconBox('grief')).toEqual({ width: 19.1, height: 61.1 });
    expect(mapIconBox('agency')).toEqual({ width: 77, height: 32 });
  });

  it("always draws Figma's six fixed-colour circles, even for one family", async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    const drawn = circles();
    expect(drawn).toHaveLength(6);
    // Figma 7128:2754 / 2753 / 2752 / 2751 / 2750 / 2749, inner to outer.
    expect(drawn.map(c => [c.stroke, c.strokeWidth])).toEqual([
      [palette.trend.lavender, borderWidth.thick],
      [palette.gold.dark, borderWidth.thick],
      [palette.trend.aqua, borderWidth.thick],
      [palette.navy.light, borderWidth.regular],
      [palette.navy.light, borderWidth.regular],
      [palette.navy.light, borderWidth.regular],
    ]);
    const radii = drawn.map(c => (c.r ?? 0) + (c.strokeWidth ?? 0) / 2);
    radii.forEach((r, i) => {
      if (i > 0) expect(r).toBeGreaterThan(radii[i - 1]);
    });
    // Static: no pattern, trend or intensity changes them.
    drawn.forEach(c => expect(c.strokeDasharray).toBeUndefined());
  });

  it('draws two families with no placeholders', async () => {
    useSnapshots(snapshotWith(fourMixed.loops.slice(0, 2)));
    await renderScreen();
    expect(orbitLabels()).toEqual([
      'Grief, Softening, high intensity',
      'Overwhelm, Rising, high intensity',
    ]);
  });

  it('draws three families, one per trend colour', async () => {
    useSnapshots(snapshotWith(fourMixed.loops.slice(0, 3)));
    await renderScreen();
    expect(orbitLabels()).toEqual([
      'Grief, Softening, high intensity',
      'Overwhelm, Rising, high intensity',
      'Pressure, Steady, medium intensity',
    ]);
    const colours = orbitLabels().map(l => nodeStyle(l).borderColor);
    expect(new Set(colours).size).toBe(3);
  });

  it('info pages show the Figma 7128:2361 / 7128:2369 copy', async () => {
    useScenario('six_families');
    await renderScreen();
    fireEvent.press(screen.getByLabelText('About the Echo Map'));
    expect(
      screen.getByText(/^The Echo Map shows how your inner patterns move/),
    ).toBeTruthy();
    expect(
      screen.getByText('This isn’t a score. It’s awareness — made visible.'),
    ).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Next'));
    expect(screen.getByText('Distance = influence')).toBeTruthy();
    // Page 2 is a list: each line is a Text with a SemiBold lead nested in
    // it, so read every line's full text (lead + rest).
    const lineText = (node: unknown): string => {
      if (typeof node === 'string') return node;
      if (Array.isArray(node)) return node.map(lineText).join('');
      const children = (node as { props?: { children?: unknown } } | null)
        ?.props?.children;
      return children === undefined ? '' : lineText(children);
    };
    const page2 = ['Near YOU:', 'Middle orbit:', 'Outer orbit:'].map(lead =>
      lineText(screen.getByText(lead).parent?.props.children),
    );
    expect(page2).toEqual([
      'Near YOU: Actively shaping how you feel, think, or react right now.',
      'Middle orbit: Still present, but no longer in control.',
      'Outer orbit: Easing. Less pull. Integration happening.',
    ]);
    expect(
      screen.getByText(
        'Patterns move as you do.\nSmall shifts add up.\nThis map isn’t you — it reflects what you’re working through.',
      ),
    ).toBeTruthy();
  });

  it("shows Figma's footer instead of a legend (owner decision, 7128:2793)", async () => {
    useScenario('six_families');
    await renderScreen();
    expect(screen.queryByTestId('rr-map-legend')).toBeNull();
    expect(screen.queryByText('Closer to YOU = stronger right now')).toBeNull();
    expect(
      screen.queryByText('Colour shows the trend, not how strong it is'),
    ).toBeNull();
    ['Rising', 'Steady', 'Softening', 'Building history'].forEach(t =>
      expect(screen.queryByText(t)).toBeNull(),
    );
    const footer = screen.getByText('This is a mirror, not a label.');
    // Heading XS Italic 20/24, Paragraph-2 (Figma 7128:2793).
    expect(flatten(footer.props.style)).toMatchObject({
      fontFamily: fontFamily.headingItalic,
      fontStyle: 'italic',
      fontSize: fontSize.l,
      lineHeight: lineHeight.m,
      color: palette.gold.subtlest,
      textAlign: 'center',
    });
    // Trend and strength stay in each node's screen-reader label.
    expect(
      screen.getByLabelText('Agency, Building history, medium intensity'),
    ).toBeTruthy();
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

  it('makes the detail overlay modal for screen readers', async () => {
    useScenario('six_families');
    await renderScreen();
    expect(
      screen.getByTestId('rr-map-content').props.importantForAccessibility,
    ).toBe('auto');
    fireEvent.press(screen.getByLabelText('Grief, Softening, high intensity'));
    expect(
      screen.getByTestId('rr-map-detail').props.accessibilityViewIsModal,
    ).toBe(true);
    // Hidden from the accessibility tree: only found when asking for hidden.
    expect(screen.queryByTestId('rr-map-content')).toBeNull();
    const content = screen.getByTestId('rr-map-content', {
      includeHiddenElements: true,
    });
    expect(content.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(content.props.accessibilityElementsHidden).toBe(true);
    // The LogoHeader sits inside the hidden wrapper too: TalkBack ignores
    // accessibilityViewIsModal, so only this hides it on Android.
    expect(
      within(content).getByTestId('logo-header', {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
  });

  it('closes the detail overlay on Android back instead of leaving the screen', async () => {
    const handlers: (() => boolean | null | undefined)[] = [];
    jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_event, handler) => {
        handlers.push(handler);
        return {
          remove: () => {
            handlers.splice(handlers.indexOf(handler), 1);
          },
        };
      });
    useScenario('six_families');
    await renderScreen();
    fireEvent.press(screen.getByLabelText('Grief, Softening, high intensity'));
    expect(screen.getByTestId('rr-map-detail')).toBeTruthy();
    let consumed: boolean | null | undefined;
    act(() => {
      consumed = handlers[handlers.length - 1]?.();
    });
    expect(consumed).toBe(true);
    expect(screen.queryByTestId('rr-map-detail')).toBeNull();
    expect(mockGoBack).not.toHaveBeenCalled();
    expect(handlers).toHaveLength(0);
  });

  it('shows the latest snapshot in an open overlay and closes it when the family goes', async () => {
    const newLine = 'A newer line for grief.';
    const updated = {
      ...sixFamilies,
      loops: sixFamilies.loops.map(l =>
        l.loop_family === 'grief' ? { ...l, reflection_line: newLine } : l,
      ),
    };
    const withoutGrief = {
      ...sixFamilies,
      loops: sixFamilies.loops.filter(l => l.loop_family !== 'grief'),
    };
    useSnapshots(sixFamilies, updated, withoutGrief);
    await renderScreen();
    fireEvent.press(screen.getByLabelText('Grief, Softening, high intensity'));
    await act(async () => {
      await getSnapshotStore().refresh();
    });
    expect(screen.getByText(newLine)).toBeTruthy();
    await act(async () => {
      await getSnapshotStore().refresh();
    });
    expect(screen.queryByTestId('rr-map-detail')).toBeNull();
    expect(orbitLabels()).toHaveLength(5);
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

  it('offline with nothing loaded yet says it is offline', async () => {
    useSnapshots(new RRApiErrorV11('network_error', 'offline'));
    await renderScreen();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();
    expect(
      screen.getByText('You’re offline. Check your connection and try again.'),
    ).toBeTruthy();
  });

  it('offline after a good load keeps the map and says it is offline', async () => {
    useSnapshots(sixFamilies, new RRApiErrorV11('network_error', 'offline'));
    await renderScreen();
    await act(async () => {
      await getSnapshotStore()
        .refresh()
        .catch(() => undefined);
    });
    expect(screen.getAllByTestId('rr-map-orbit')).toHaveLength(6);
    expect(
      screen.getByText('You’re offline. Showing your last saved patterns.'),
    ).toBeTruthy();
  });

  it('stale shows the last-updated time', async () => {
    useScenario('stale');
    await renderScreen();
    expect(screen.getByText(/^Last updated /)).toBeTruthy();
  });

  it('Private Mode hides the orbits until Reveal', async () => {
    __setPrefsClientForTests(new MockPrefsClient({ private_mode: true }));
    useScenario('six_families');
    await renderScreen();
    expect(screen.queryAllByTestId('rr-map-orbit')).toHaveLength(0);
    expect(screen.getByText('PRIVATE MODE')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Reveal patterns'));
    });
    expect(screen.getAllByTestId('rr-map-orbit')).toHaveLength(6);
  });

  it('Private Mode: hides the orbits while the flags are unknown, then shows them once it is off', async () => {
    const prefs = deferredPrefs();
    useScenario('six_families');
    await renderScreen();
    expect(screen.getByText('PRIVATE MODE')).toBeTruthy();
    expect(screen.queryAllByTestId('rr-map-orbit')).toHaveLength(0);
    await act(async () => prefs.resolve(false));
    expect(screen.queryByText('PRIVATE MODE')).toBeNull();
    expect(screen.getAllByTestId('rr-map-orbit')).toHaveLength(6);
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

    it('is off when the user’s reduced-motion preference is on', async () => {
      __setPrefsClientForTests(new MockPrefsClient({ reduced_motion: true }));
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

  // Dev-Master 7961:2328 — the third Echo Map info page.
  it('the info overlay has the "WHAT IS INTENSITY?" page third', async () => {
    useScenario('section6_rising_high');
    await renderScreen();
    fireEvent.press(screen.getByLabelText('About the Echo Map'));
    fireEvent.press(screen.getByLabelText('Next'));
    fireEvent.press(screen.getByLabelText('Next'));
    expect(screen.getByText('WHAT IS INTENSITY?')).toBeTruthy();
    expect(screen.queryByLabelText('Next')).toBeNull();
  });
});

// Figma 7128:3134 / 7128:2795 have no Back · title · info row; the unframed
// states share the layout (deliberate exception, FIGMA_VS_HANDOFF #17).
describe('ReflectionRoomEchoMapScreen — state layouts drop the title row', () => {
  function scrollPad(): unknown {
    const [sv] = screen.UNSAFE_root.findAll(
      n => (n.type as unknown) === 'ScrollView',
    );
    return flatten(sv.props.contentContainerStyle).paddingTop;
  }
  function expectRowless(): void {
    expect(screen.queryByLabelText('Back')).toBeNull();
    expect(screen.queryByLabelText('About the Echo Map')).toBeNull();
    expect(screen.queryByText('ECHO MAP')).toBeNull();
    expect(
      screen.queryByText('See what’s repeating, and ready to change.'),
    ).toBeNull();
  }

  it('loading: the heading takes the title position (7128:3134), no row or subhead', () => {
    useScenario('six_families');
    render(<ReflectionRoomEchoMapScreen />);
    expect(screen.getByText('YOUR ECHO MAP IS LOADING...')).toBeTruthy();
    expectRowless();
    expect(scrollPad()).toBe(RR_HEADER_GAP);
  });

  it('loading keeps a screen-reader heading in a live region', () => {
    useScenario('six_families');
    render(<ReflectionRoomEchoMapScreen />);
    expect(
      screen.getByText('YOUR ECHO MAP IS LOADING...').props.accessibilityRole,
    ).toBe('header');
    expect(
      screen.getByTestId('rr-map-loading').props.accessibilityLiveRegion,
    ).toBe('polite');
  });

  it('analysis pending with nothing to show: loading layout, no row', async () => {
    useSnapshots({ ...insufficientEvidence, analysis_status: 'pending' });
    await renderScreen();
    expect(screen.getByText('YOUR ECHO MAP IS LOADING...')).toBeTruthy();
    expectRowless();
    expect(scrollPad()).toBe(RR_HEADER_GAP);
  });

  it('error: message 180 below the header (7128:2795), no title row', async () => {
    useSnapshots(new Error('offline'));
    await renderScreen();
    expect(screen.getByText('RESULTS NOT AVAILABLE')).toBeTruthy();
    expectRowless();
    expect(scrollPad()).toBe(RR_STATE_TOP_GAP);
  });

  it.each(['no_active', 'insufficient_evidence', 'stale'] as const)(
    '%s: message 180 below the header, no title row',
    async scenario => {
      useScenario(scenario);
      await renderScreen();
      expectRowless();
      expect(scrollPad()).toBe(RR_STATE_TOP_GAP);
    },
  );

  it('no active keeps the handoff copy and OPEN MIRROR CHAT (no Figma frame)', async () => {
    useScenario('no_active');
    await renderScreen();
    expect(screen.getByText('NO LOOPS FOUND')).toBeTruthy();
    expect(screen.queryByText('GO HOME')).toBeNull();
    expect(screen.getByText('OPEN MIRROR CHAT')).toBeTruthy();
  });

  it('the map keeps the title row', async () => {
    useScenario('six_families');
    await renderScreen();
    expect(screen.getByLabelText('Back')).toBeTruthy();
    expect(screen.getByLabelText('About the Echo Map')).toBeTruthy();
  });
});

describe('Echo Map — layout', () => {
  it("loading skeleton shows all six icons at Figma's 50% (7128:3134)", () => {
    useScenario('six_families');
    render(<ReflectionRoomEchoMapScreen />);
    const icons = screen.getAllByTestId('rr-map-skeleton-icon', {
      includeHiddenElements: true,
    });
    expect(icons).toHaveLength(6);
    icons.forEach(i => expect(flatten(i.props.style).opacity).toBe(0.5));
  });

  it('loading skeleton draws six full-strength 1pt amber rings (7128:3467–3472)', () => {
    useScenario('six_families');
    render(<ReflectionRoomEchoMapScreen />);
    const rings = screen.UNSAFE_root.findAll(
      n => (n.props as { testID?: string }).testID === 'rr-map-skeleton-ring',
    ).map(n => n.props as SvgProps);
    expect(rings).toHaveLength(6);
    rings.forEach(r => {
      expect(r.stroke).toBe(palette.gold.dark);
      expect(r.strokeWidth).toBe(borderWidth.regular);
      expect(r.strokeOpacity ?? 1).toBe(1);
    });
  });

  it('loading skeleton puts each icon in its 7128:3134 slot, connector from its own ring', () => {
    useScenario('six_families');
    render(<ReflectionRoomEchoMapScreen />);
    const centre = (family: string) => {
      const n = svgPart(`rr-map-skeleton-node-${family}`) as unknown as {
        style: unknown;
      };
      const st = flatten(n.style) as {
        left: number;
        top: number;
        width: number;
      };
      return { x: st.left + st.width / 2, y: st.top + st.width / 2 };
    };
    const transition = centre('transition');
    const overwhelm = centre('overwhelm');
    const selfSilencing = centre('self_silencing');
    const grief = centre('grief');
    // Spiral on top, drop at the bottom, feather upper-left, candle lower-right.
    expect(transition.y).toBeLessThan(selfSilencing.y);
    expect(overwhelm.y).toBeGreaterThan(grief.y);
    expect(selfSilencing.x).toBeLessThan(transition.x);
    expect(grief.x).toBeGreaterThan(overwhelm.x);
    LOOP_FAMILIES.forEach(f => {
      const c = svgPart(`rr-map-skeleton-connector-${f}`);
      expect(c.stroke).toBe(palette.gold.dark);
      expect(c.strokeWidth).toBe(borderWidth.thin);
    });
  });

  it('puts the map title row 40 below the Figma header frame (LogoHeader pad included)', async () => {
    useScenario('six_families');
    await renderScreen();
    const pads = screen.UNSAFE_root.findAll(
      n => (n.type as unknown) === 'ScrollView',
    ).map(sv => flatten(sv.props.contentContainerStyle).paddingTop);
    expect(pads).toContain(RR_HEADER_GAP);
    expect(pads).not.toContain(40);
  });
});

describe('Echo Map — large text', () => {
  // The app-wide Text.defaultProps cap is ignored under React 19, so the
  // Cormorant titles cap themselves: uncapped, "ECHO MAP" broke mid-word at
  // the largest accessibility size on an iPhone SE.
  it('caps font scaling on the title and the state heading', async () => {
    useScenario('six_families');
    await renderScreen();
    expect(screen.getByText('ECHO MAP').props.maxFontSizeMultiplier).toBe(
      MAX_FONT_SIZE_MULTIPLIER,
    );
  });

  it('sizes node labels up front, never with adjustsFontSizeToFit (cold-launch shrink)', async () => {
    // iOS (new arch) ignores minimumFontScale and fits down to 4pt, which drew
    // "Overwhelm" tiny on some cold launches. The size is computed instead.
    useScenario('six_families');
    await renderScreen();
    const nodeSize = nodeStyle('Overwhelm, Rising, high intensity').width;
    for (const [text, family] of [
      ['Overwhelm', 'overwhelm'],
      ['Transition', 'transition'],
      ['Self-\nsilencing', 'self_silencing'],
    ] as const) {
      const label = screen.getByText(text);
      expect(label.props.adjustsFontSizeToFit).toBeFalsy();
      expect(label.props.minimumFontScale).toBeUndefined();
      // The computed size already includes the capped system text scale.
      expect(label.props.allowFontScaling).toBe(false);
      const style = flatten(label.props.style);
      const want = nodeLabelFont(family, nodeSize, 1);
      expect(style.fontSize).toBeCloseTo(want.fontSize, 5);
      expect(style.lineHeight).toBeCloseTo(want.lineHeight, 5);
      expect(style.width).toBe(nodeSize);
    }
  });

  it('caps font scaling on the YOU label inside the fixed centre circle', async () => {
    useScenario('six_families');
    await renderScreen();
    expect(
      // The centre label is decorative (hidden from screen readers).
      screen.getByText('YOU', { includeHiddenElements: true }).props
        .maxFontSizeMultiplier,
    ).toBe(MAX_FONT_SIZE_MULTIPLIER);
  });

  it('caps font scaling on the loading heading', () => {
    useScenario('six_families');
    render(<ReflectionRoomEchoMapScreen />);
    expect(
      screen.getByText('YOUR ECHO MAP IS LOADING...').props
        .maxFontSizeMultiplier,
    ).toBe(MAX_FONT_SIZE_MULTIPLIER);
  });
});
