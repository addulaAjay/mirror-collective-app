/**
 * Echo Map view model (handoff V1.1 §7, §9, §14): the same state rules as
 * Echo Signature, but the Map shows every active family, at most six.
 */
import analysisPending from '../v11/__fixtures__/analysis_pending.json';
import fourMixed from '../v11/__fixtures__/four_mixed.json';
import insufficientEvidence from '../v11/__fixtures__/insufficient_evidence.json';
import noActive from '../v11/__fixtures__/no_active.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import stale from '../v11/__fixtures__/stale.json';
import { MAP_MAX_ORBITS, mapView } from '../v11/mapView';
import { parseSnapshot } from '../v11/parseSnapshot';
import type { SnapshotStoreState } from '../v11/snapshotStore';

function state(
  raw: unknown | null,
  extra: Partial<SnapshotStoreState> = {},
): SnapshotStoreState {
  return {
    snapshot: raw === null ? null : parseSnapshot(raw),
    receivedAt: raw === null ? null : 1_000,
    loading: false,
    error: null,
    ...extra,
  };
}

describe('mapView', () => {
  it('shows at most six orbits', () => {
    expect(MAP_MAX_ORBITS).toBe(6);
  });

  it('shows all six families, in the backend ranking', () => {
    const view = mapView(state(sixFamilies));
    expect(view.kind).toBe('cards');
    if (view.kind !== 'cards') return;
    expect(view.loops.map(l => l.loop_family)).toEqual([
      'grief',
      'overwhelm',
      'pressure',
      'self_silencing',
      'transition',
      'agency',
    ]);
  });

  it('never pads: four loops give four orbits', () => {
    const view = mapView(state(fourMixed));
    expect(view.kind === 'cards' && view.loops).toHaveLength(4);
  });

  it('caps a longer list at six', () => {
    const raw = parseSnapshot(sixFamilies);
    const seven = {
      ...raw,
      loops: [...raw.loops, { ...raw.loops[0], loop_family: 'grief' as const }],
    };
    const view = mapView({
      snapshot: seven,
      receivedAt: 1,
      loading: false,
      error: null,
    });
    expect(view.kind === 'cards' && view.loops).toHaveLength(6);
  });

  it('uses the same message states as the Signature', () => {
    expect(mapView(state(null))).toEqual({ kind: 'loading' });
    expect(mapView(state(null, { error: new Error('x') }))).toEqual({
      kind: 'error',
      offline: false,
    });
    expect(mapView(state(insufficientEvidence))).toMatchObject({
      kind: 'message',
      message: 'insufficient_evidence',
    });
    expect(mapView(state(stale))).toMatchObject({ message: 'stale' });
    expect(mapView(state(noActive))).toMatchObject({ message: 'no_active' });
  });

  it('keeps a pending snapshot on screen with a notice', () => {
    expect(mapView(state(analysisPending))).toMatchObject({
      kind: 'cards',
      notice: { kind: 'analysis_pending' },
    });
  });
});
