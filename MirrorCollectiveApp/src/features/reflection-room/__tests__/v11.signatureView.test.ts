/**
 * Echo Signature view model (handoff V1.1 §7, §9, §14): which state the
 * screen shows for every snapshot/store combination.
 */
import analysisPending from '../v11/__fixtures__/analysis_pending.json';
import firstObservation from '../v11/__fixtures__/first_observation.json';
import fourMixed from '../v11/__fixtures__/four_mixed.json';
import insufficientEvidence from '../v11/__fixtures__/insufficient_evidence.json';
import noActive from '../v11/__fixtures__/no_active.json';
import section6 from '../v11/__fixtures__/section6_rising_high.json';
import sixFamilies from '../v11/__fixtures__/six_families.json';
import stale from '../v11/__fixtures__/stale.json';
import { RRApiErrorV11 } from '../v11/client';
import { parseSnapshot } from '../v11/parseSnapshot';
import { signatureView, SIGNATURE_MAX_CARDS } from '../v11/signatureView';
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

describe('signatureView', () => {
  it('is loading before the first snapshot arrives', () => {
    expect(signatureView(state(null))).toEqual({ kind: 'loading' });
    expect(signatureView(state(null, { loading: true }))).toEqual({
      kind: 'loading',
    });
  });

  it('is an error when the first fetch fails (no last good snapshot)', () => {
    expect(signatureView(state(null, { error: new Error('offline') }))).toEqual(
      { kind: 'error', offline: false },
    );
  });

  it('keeps loading (not error) while a retry is in flight', () => {
    expect(
      signatureView(state(null, { error: new Error('x'), loading: true })),
    ).toEqual({ kind: 'loading' });
  });

  it('shows one card for the §6 fixture', () => {
    const v = signatureView(state(section6));
    expect(v.kind).toBe('cards');
    if (v.kind !== 'cards') return;
    expect(v.loops.map(l => l.loop_family)).toEqual(['overwhelm']);
    expect(v.notice).toBeNull();
  });

  it('takes the first three loops in backend order and never pads', () => {
    const v = signatureView(state(sixFamilies));
    if (v.kind !== 'cards') throw new Error(v.kind);
    expect(v.loops).toHaveLength(SIGNATURE_MAX_CARDS);
    const backendOrder = parseSnapshot(sixFamilies)
      .loops.slice(0, 3)
      .map(l => l.loop_family);
    expect(v.loops.map(l => l.loop_family)).toEqual(backendOrder);

    const four = signatureView(state(fourMixed));
    if (four.kind !== 'cards') throw new Error(four.kind);
    expect(four.loops.map(l => l.loop_family)).toEqual([
      'grief',
      'overwhelm',
      'pressure',
    ]);
  });

  it('keeps first-observed loops as cards (Building history, trend null)', () => {
    const v = signatureView(state(firstObservation));
    if (v.kind !== 'cards') throw new Error(v.kind);
    expect(v.loops[0].trend_state).toBeNull();
  });

  it('no evidence → empty state (Open Mirror Chat)', () => {
    expect(signatureView(state(insufficientEvidence))).toEqual({
      kind: 'message',
      message: 'insufficient_evidence',
      notice: null,
    });
  });

  it('stale evidence → stale message with the last-updated (evidence) time', () => {
    expect(signatureView(state(stale))).toEqual({
      kind: 'message',
      message: 'stale',
      notice: { kind: 'stale', asOf: stale.observed_through },
    });
  });

  it('a failed refresh over a stale snapshot shows the refresh notice instead', () => {
    expect(
      signatureView(state(stale, { error: new Error('x') })),
    ).toMatchObject({
      kind: 'message',
      message: 'stale',
      notice: { kind: 'refresh_failed' },
    });
  });

  it('offline with no snapshot yet is an offline error', () => {
    const err = new RRApiErrorV11('network_error', 'offline');
    expect(signatureView(state(null, { error: err }))).toEqual({
      kind: 'error',
      offline: true,
    });
  });

  it('offline keeps the last snapshot and says it is offline, with its time', () => {
    const err = new RRApiErrorV11('network_error', 'offline');
    const v = signatureView(state(section6, { error: err }));
    if (v.kind !== 'cards') throw new Error(v.kind);
    expect(v.loops).toHaveLength(1);
    expect(v.notice).toEqual({
      kind: 'offline',
      asOf: section6.observed_through,
    });
  });

  it('a non-network error is a plain refresh failure, not offline', () => {
    const err = new RRApiErrorV11('unknown', 'boom');
    const v = signatureView(state(section6, { error: err }));
    if (v.kind !== 'cards') throw new Error(v.kind);
    expect(v.notice?.kind).toBe('refresh_failed');
  });

  it('ready but no active families → no-active message', () => {
    expect(signatureView(state(noActive))).toMatchObject({
      kind: 'message',
      message: 'no_active',
    });
  });

  it('analysis pending keeps the cards and adds a processing notice with the evidence time', () => {
    const v = signatureView(state(analysisPending));
    if (v.kind !== 'cards') throw new Error(v.kind);
    expect(v.loops).toHaveLength(1);
    expect(v.notice).toEqual({
      kind: 'analysis_pending',
      asOf: '2026-09-28T12:00:00Z',
    });
  });

  it('analysis error adds a retry notice', () => {
    const raw = { ...section6, analysis_status: 'error' };
    const v = signatureView(state(raw));
    if (v.kind !== 'cards') throw new Error(v.kind);
    expect(v.notice).toEqual({
      kind: 'analysis_error',
      asOf: section6.observed_through,
    });
  });

  it('a failed refresh keeps the last snapshot and says it is not fresh', () => {
    const v = signatureView(state(section6, { error: new Error('offline') }));
    if (v.kind !== 'cards') throw new Error(v.kind);
    expect(v.loops).toHaveLength(1);
    // The evidence time, same as the analysis notices (§14).
    expect(v.notice).toEqual({
      kind: 'refresh_failed',
      asOf: section6.observed_through,
    });
  });

  it('a failed refresh on an empty snapshot still flags it', () => {
    const v = signatureView(
      state(insufficientEvidence, { error: new Error('offline') }),
    );
    expect(v).toMatchObject({
      kind: 'message',
      message: 'insufficient_evidence',
      notice: { kind: 'refresh_failed' },
    });
  });

  it.each([
    ['insufficient_evidence', insufficientEvidence],
    ['stale', stale],
    ['no_active', noActive],
  ])(
    'pending analysis with no loops (%s) is a processing message, not an empty result',
    (_name, fixture) => {
      const raw = { ...(fixture as object), analysis_status: 'pending' };
      expect(signatureView(state(raw))).toEqual({
        kind: 'message',
        message: 'analysis_pending',
        notice: null,
      });
    },
  );

  it.each([
    ['insufficient_evidence', insufficientEvidence],
    ['stale', stale],
    ['no_active', noActive],
  ])(
    'failed analysis with no loops (%s) is a retry message, not an empty result',
    (_name, fixture) => {
      const raw = { ...(fixture as object), analysis_status: 'error' };
      expect(signatureView(state(raw))).toEqual({
        kind: 'message',
        message: 'analysis_error',
        notice: null,
      });
    },
  );

  it('a failed refresh over a pending empty snapshot keeps the refresh notice', () => {
    const raw = { ...insufficientEvidence, analysis_status: 'pending' };
    expect(
      signatureView(state(raw, { error: new Error('offline') })),
    ).toMatchObject({
      kind: 'message',
      message: 'analysis_pending',
      notice: { kind: 'refresh_failed' },
    });
  });

  it('as-of falls back to generated_at when there is no evidence time', () => {
    const raw = { ...section6, observed_through: null };
    for (const extra of [
      {},
      { error: new Error('offline') },
    ] as Partial<SnapshotStoreState>[]) {
      for (const analysis_status of ['pending', 'error']) {
        const v = signatureView(state({ ...raw, analysis_status }, extra));
        if (v.kind !== 'cards') throw new Error(v.kind);
        expect(v.notice?.asOf).toBe(section6.generated_at);
      }
    }
  });

  it('does not mutate the snapshot loops', () => {
    const s = state(sixFamilies);
    const before = s.snapshot?.loops.length;
    signatureView(s);
    expect(s.snapshot?.loops.length).toBe(before);
  });
});
