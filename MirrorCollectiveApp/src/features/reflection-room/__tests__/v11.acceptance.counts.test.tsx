/**
 * Handoff V1.1 §16 "Counts and consistency" across the three pattern screens:
 * zero, one, two, three and six active families render correctly on the Echo
 * Signature, Echo Map and Mirror Moment; ties keep the backend order; and the
 * app never re-scores or re-sorts (demo step 6: "Signature, Map and Moment
 * show the same family, trend and ordering").
 *
 * See docs/reflection-room-v1_1/ACCEPTANCE.md.
 */

import {
  act,
  render,
  screen,
  type RenderResult,
} from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo } from 'react-native';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';
(jest.requireMock('react-native-svg') as Record<string, unknown>).SvgXml =
  'SvgXml';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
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
import ReflectionRoomEchoSignatureScreen from '@screens/reflectionRoom/ReflectionRoomEchoSignatureScreen';
import ReflectionRoomMirrorMomentScreen from '@screens/reflectionRoom/ReflectionRoomMirrorMomentScreen';

import { __setPrefsClientForTests, __setRRClientV11ForTests } from '../v11';
import noActive from '../v11/__fixtures__/no_active.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import type { RRClientV11 } from '../v11/client';
import { MockPrefsClient } from '../v11/preferences';

type FixtureLoop = (typeof sixFamilies.loops)[number];
type Family = FixtureLoop['loop_family'];

const BY_FAMILY: Readonly<Record<string, FixtureLoop>> = Object.fromEntries(
  sixFamilies.loops.map(l => [l.loop_family, l]),
);

/** A ready snapshot whose loops are exactly `loops`, in the given order. */
function snapshotOf(loops: readonly FixtureLoop[], id: string): unknown {
  return { ...sixFamilies, snapshot_id: id, loops };
}

function pick(...families: Family[]): FixtureLoop[] {
  return families.map(f => BY_FAMILY[f]);
}

/** Every render reads this snapshot: one fresh store per screen. */
function serve(snapshot: unknown): void {
  __setRRClientV11ForTests({
    getSnapshot: jest.fn().mockResolvedValue(snapshot),
  } as unknown as RRClientV11);
}

let mounted: RenderResult | null = null;

/** Unmount the previous screen, then render `ui` on a fresh store. */
async function renderFresh(
  ui: React.ReactElement,
  snapshot: unknown,
): Promise<RenderResult> {
  mounted?.unmount();
  serve(snapshot);
  mounted = render(ui);
  await act(async () => {});
  return mounted;
}

/** "Family, Trend, band intensity" — shared by Signature cards and Map nodes. */
const familyTrendBand = (label: string): string => label.split('.')[0];

async function signatureCards(snapshot: unknown): Promise<string[]> {
  await renderFresh(<ReflectionRoomEchoSignatureScreen />, snapshot);
  return screen
    .queryAllByTestId('rr-signature-card')
    .map(c => familyTrendBand(c.props.accessibilityLabel as string));
}

async function mapOrbits(snapshot: unknown): Promise<string[]> {
  await renderFresh(<ReflectionRoomEchoMapScreen />, snapshot);
  return screen
    .queryAllByTestId('rr-map-orbit')
    .map(o => o.props.accessibilityLabel as string);
}

async function momentOptions(snapshot: unknown): Promise<string[]> {
  await renderFresh(<ReflectionRoomMirrorMomentScreen />, snapshot);
  return screen
    .queryAllByTestId(/^rr-moment-option-/)
    .map(o => (o.props.testID as string).replace('rr-moment-option-', ''));
}

beforeEach(() => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
  __setPrefsClientForTests(new MockPrefsClient());
});

afterEach(() => {
  mounted?.unmount();
  mounted = null;
  __setRRClientV11ForTests(null);
  __setPrefsClientForTests(null);
  jest.restoreAllMocks();
});

describe('§16 counts: 0, 1, 2, 3 and 6 active families', () => {
  const SIX = sixFamilies.loops.map(l => l.loop_family) as Family[];

  it.each([0, 1, 2, 3, 6])(
    '%i families: Signature ≤3 cards, Map one orbit each, Moment ≤3 options',
    async n => {
      const snapshot =
        n === 0 ? noActive : snapshotOf(pick(...SIX.slice(0, n)), `snap_${n}`);
      const shown = SIX.slice(0, Math.min(n, 3));

      const cards = await signatureCards(snapshot);
      const orbits = await mapOrbits(snapshot);
      const options = await momentOptions(snapshot);

      expect(cards).toHaveLength(Math.min(n, 3));
      expect(orbits).toHaveLength(n);
      expect(options).toEqual(shown);
      // Never padded with placeholders.
      expect(new Set(orbits).size).toBe(n);
    },
  );
});

describe('§16 consistency: no separate frontend scoring', () => {
  // Deliberately NOT in intensity order (0.43, 0.70, 0.75): if any screen
  // re-ranked by intensity the order would flip.
  const backendOrder = pick('agency', 'pressure', 'grief');
  const snapshot = snapshotOf(backendOrder, 'snap_backend_order');

  it('Signature, Map and Moment show the same families and trends in the backend order', async () => {
    const cards = await signatureCards(snapshot);
    const orbits = await mapOrbits(snapshot);
    const options = await momentOptions(snapshot);

    expect(cards).toEqual([
      'Agency, Building history, medium intensity',
      'Pressure, Rising, high intensity',
      'Grief, Softening, high intensity',
    ]);
    expect(orbits).toEqual(cards);
    expect(options).toEqual(['agency', 'pressure', 'grief']);
  });

  it('ties keep the backend order on every screen', async () => {
    // Equal intensity (0.75): the backend breaks the tie (last_seen, then
    // family); the app must not re-break it alphabetically.
    const tied = snapshotOf(
      [
        { ...BY_FAMILY.overwhelm, last_seen: '2026-09-28T12:00:00Z' },
        { ...BY_FAMILY.grief, last_seen: '2026-09-27T12:00:00Z' },
      ],
      'snap_tie',
    );
    const cards = await signatureCards(tied);
    const orbits = await mapOrbits(tied);
    const options = await momentOptions(tied);

    expect(cards).toEqual([
      'Overwhelm, Rising, high intensity',
      'Grief, Softening, high intensity',
    ]);
    expect(orbits).toEqual(cards);
    expect(options).toEqual(['overwhelm', 'grief']);
  });

  it('is stable: rendering the same snapshot twice gives the same order', async () => {
    const first = await mapOrbits(snapshot);
    const second = await mapOrbits(snapshot);
    expect(second).toEqual(first);
  });
});
