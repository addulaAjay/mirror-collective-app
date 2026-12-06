/**
 * rr-1.1 snapshot parsing against the shared backend fixtures (handoff §7, §14).
 * Fixtures are copied from the backend by scripts/sync-rr-fixtures.mjs.
 */

import agencyLow from '../v11/__fixtures__/agency_low.json';
import analysisPending from '../v11/__fixtures__/analysis_pending.json';
import firstObservation from '../v11/__fixtures__/first_observation.json';
import fourMixed from '../v11/__fixtures__/four_mixed.json';
import insufficientEvidence from '../v11/__fixtures__/insufficient_evidence.json';
import noActive from '../v11/__fixtures__/no_active.json';
import section6 from '../v11/__fixtures__/section6_rising_high.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import stale from '../v11/__fixtures__/stale.json';
import { SnapshotContractError, parseSnapshot } from '../v11/parseSnapshot';

const ALL = {
  agencyLow,
  analysisPending,
  firstObservation,
  fourMixed,
  insufficientEvidence,
  noActive,
  section6,
  sixFamilies,
  stale,
};

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe('parseSnapshot', () => {
  it.each(Object.entries(ALL))(
    'accepts backend fixture %s',
    (_name, fixture) => {
      expect(() => parseSnapshot(fixture)).not.toThrow();
    },
  );

  it('reads the handoff §6 example', () => {
    const s = parseSnapshot(section6);
    expect(s.status).toBe('ready');
    expect(s.loops).toHaveLength(1);
    const [loop] = s.loops;
    expect(loop.loop_family).toBe('overwhelm');
    expect(loop.trend_state).toBe('rising');
    expect(loop.intensity_score).toBe(0.75);
    expect(loop.intensity_label).toBe('high');
    expect(loop.action_label).toBe('Ease Overwhelm');
  });

  it('keeps Building history as a null trend', () => {
    const [loop] = parseSnapshot(firstObservation).loops;
    expect(loop.trend_state).toBeNull();
    expect(loop.trend_status).toBe('insufficient_history');
  });

  it('returns empty loops for no evidence and stale', () => {
    expect(parseSnapshot(insufficientEvidence).loops).toEqual([]);
    expect(parseSnapshot(stale).status).toBe('stale');
  });

  it('rejects a null trend without insufficient_history', () => {
    const bad = clone(section6);
    (bad.loops[0] as { trend_state: string | null }).trend_state = null;
    expect(() => parseSnapshot(bad)).toThrow(SnapshotContractError);
  });

  it('rejects an unknown family or trend', () => {
    const badFamily = clone(section6);
    badFamily.loops[0].loop_family = 'calm';
    expect(() => parseSnapshot(badFamily)).toThrow(SnapshotContractError);

    const badTrend = clone(section6);
    badTrend.loops[0].trend_state = 'improving';
    expect(() => parseSnapshot(badTrend)).toThrow(SnapshotContractError);
  });

  it('rejects an out-of-range score', () => {
    const bad = clone(section6);
    bad.loops[0].intensity_score = 1.4;
    expect(() => parseSnapshot(bad)).toThrow(SnapshotContractError);
  });

  it('rejects loops on a non-ready snapshot', () => {
    const bad = clone(section6);
    bad.status = 'stale';
    expect(() => parseSnapshot(bad)).toThrow(SnapshotContractError);
  });

  it('rejects duplicate families and more than six loops', () => {
    const dup = clone(fourMixed);
    dup.loops[1].loop_family = dup.loops[0].loop_family;
    expect(() => parseSnapshot(dup)).toThrow(SnapshotContractError);

    const seven = clone(sixFamilies);
    seven.loops.push(clone(seven.loops[0]));
    expect(() => parseSnapshot(seven)).toThrow(SnapshotContractError);
  });

  it('rejects the old V1 shape', () => {
    const v1 = {
      session_id: 's',
      motif_context: { motif_id: 'spiral', room_skin: 'spiral' },
      loops: [{ loop_id: 'grief', tone_state: 'rising', intensity_score: 0.5 }],
      updated_at: '2026-09-28T12:00:00Z',
    };
    expect(() => parseSnapshot(v1)).toThrow(SnapshotContractError);
  });
});
