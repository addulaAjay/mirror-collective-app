/**
 * rr-1.1 quiz response reader (handoff V1.1 §8–9).
 */
import { MOTIF_IDS } from '../types/ids';
import { parseQuizResponse } from '../v11/parseQuizResponse';

const SESSION = {
  id: 'sess-1',
  motif_id: 'tear',
  motif_name: 'Tear',
  why_text: 'Let it move.',
  assigned_at: '2026-12-06T12:00:00Z',
  expires_at: '2026-12-07T12:00:00Z',
};

describe('parseQuizResponse', () => {
  it('reads the backend envelope and keeps only rr-1.1 fields', () => {
    const body = {
      success: true,
      data: {
        session_id: 'sess-1',
        motif_session: SESSION,
        icon: 'tear',
        scores: { expression: 4, bad: 'x' },
        motif: { motif_id: 'water_drop' },
      },
    };
    expect(parseQuizResponse(body)).toEqual({
      motif_session: SESSION,
      icon: 'tear',
      scores: { expression: 4 },
    });
  });

  it('accepts the response without the envelope', () => {
    expect(
      parseQuizResponse({ motif_session: SESSION, icon: 'tear', scores: {} })
        ?.motif_session.id,
    ).toBe('sess-1');
  });

  it('falls back to the motif id when icon is missing', () => {
    expect(parseQuizResponse({ motif_session: SESSION })?.icon).toBe('tear');
  });

  it.each([
    ['null', null],
    [
      'a V1-only body',
      { data: { session_id: 's', motif: { motif_id: 'spiral' } } },
    ],
    [
      'an old motif id',
      { motif_session: { ...SESSION, motif_id: 'water_drop' } },
    ],
    ['a blank field', { motif_session: { ...SESSION, why_text: '' } }],
    ['a bad timestamp', { motif_session: { ...SESSION, expires_at: 'soon' } }],
  ])('returns null for %s', (_label, body) => {
    expect(parseQuizResponse(body)).toBeNull();
  });
});

describe('against real backend responses (main, all 11 motifs)', () => {
  // Generated from POST /reflection/quiz on backend main (PR #188).
  const bodies: unknown[] = require('./fixtures/quiz_rr11_bodies.json');

  it('covers every motif', () => {
    const ids = bodies.map(b => parseQuizResponse(b)?.motif_session.motif_id);
    expect([...ids].sort()).toEqual([...MOTIF_IDS].sort());
  });

  it.each(bodies.map((b, i) => [i, b]))(
    'body %i is a 24h session',
    (_i, body) => {
      const res = parseQuizResponse(body);
      expect(res).not.toBeNull();
      const span =
        Date.parse(res!.motif_session.expires_at) -
        Date.parse(res!.motif_session.assigned_at);
      expect(span).toBe(24 * 60 * 60 * 1000);
    },
  );
});
