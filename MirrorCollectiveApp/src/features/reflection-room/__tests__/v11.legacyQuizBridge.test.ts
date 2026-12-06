/**
 * Bridge from the rr-1.1 quiz contract to the backend's current V1
 * POST /reflection/quiz (until the backend serves `motif_session`).
 */
import { fromQuizBody, toLegacyAnswers } from '../v11/legacyQuizBridge';

const NOW = Date.parse('2026-12-06T12:00:00.000Z');
const DAY_MS = 24 * 60 * 60 * 1000;

function v1Body(motifId: string, extra: Record<string, unknown> = {}) {
  return {
    success: true,
    message: 'Reflection quiz scored successfully',
    data: {
      session_id: 'sess-123',
      motif: {
        motif_id: motifId,
        motif_name: 'Radiant Burst',
        icon: '✨',
        element: 'Fire',
        tone_tag: 'Illumination / Insight',
        why_text: 'A flash of clarity is moving through you.',
        room_skin: 'Radiant Burst Room',
        scores: { illumination: 4 },
        explanation: [],
        override_allowed: false,
      },
      ...extra,
    },
  };
}

describe('toLegacyAnswers', () => {
  it.each([
    ['burst', 'radiant_burst'],
    ['tear', 'water_drop'],
    ['brick', 'brick_stack'],
    ['spiral', 'spiral'],
  ])('maps q3 %s → %s and leaves the rest alone', (q3, expected) => {
    const answers = { q1: 'curious', q2: 'clarity', q3, q4: 'insight' };
    expect(toLegacyAnswers(answers)).toEqual({ ...answers, q3: expected });
  });

  it('does not mutate its input', () => {
    const answers = {
      q1: 'curious',
      q2: 'clarity',
      q3: 'burst',
      q4: 'insight',
    };
    toLegacyAnswers(answers);
    expect(answers.q3).toBe('burst');
  });
});

describe('fromQuizBody', () => {
  it('builds a 24h motif session from the V1 envelope', () => {
    const res = fromQuizBody(v1Body('radiant_burst'), NOW);
    expect(res).toEqual({
      motif_session: {
        id: 'sess-123',
        motif_id: 'burst',
        motif_name: 'Radiant Burst',
        why_text: 'A flash of clarity is moving through you.',
        assigned_at: new Date(NOW).toISOString(),
        expires_at: new Date(NOW + DAY_MS).toISOString(),
      },
      icon: 'burst',
      scores: { illumination: 4 },
    });
  });

  it.each([
    ['water_drop', 'tear'],
    ['brick_stack', 'brick'],
    ['pyramid', 'pyramid'],
  ])('renames motif %s → %s', (legacy, current) => {
    expect(fromQuizBody(v1Body(legacy), NOW)?.motif_session.motif_id).toBe(
      current,
    );
  });

  it('accepts the V1 data without the envelope', () => {
    expect(fromQuizBody(v1Body('spiral').data, NOW)?.motif_session.id).toBe(
      'sess-123',
    );
  });

  it('passes an rr-1.1 response through unchanged', () => {
    const rr11 = {
      motif_session: {
        id: 'motif_1',
        motif_id: 'spiral',
        motif_name: 'Spiral',
        why_text: 'Growth isn’t linear.',
        assigned_at: '2026-12-06T10:00:00.000Z',
        expires_at: '2026-12-07T10:00:00.000Z',
      },
      icon: 'spiral',
      scores: { spiral: 1 },
    };
    expect(fromQuizBody(rr11, NOW)).toEqual(rr11);
    expect(fromQuizBody({ success: true, data: rr11 }, NOW)).toEqual(rr11);
  });

  it.each([
    ['null', null],
    ['no motif', { data: { session_id: 's' } }],
    ['no session id', { data: { motif: v1Body('spiral').data.motif } }],
    ['blank why_text', v1Body('spiral', {})],
  ])('returns null for an unusable body (%s)', (label, body) => {
    const input =
      label === 'blank why_text'
        ? {
            data: {
              ...v1Body('spiral').data,
              motif: { ...v1Body('spiral').data.motif, why_text: '' },
            },
          }
        : body;
    expect(fromQuizBody(input, NOW)).toBeNull();
  });
});

describe('against real V1 responses (generated from the backend, all 11 motifs)', () => {
  // Built with the backend's QuizResponseData + build_motif_payload on main.
  const bodies: unknown[] = require('./fixtures/legacy_quiz_v1_bodies.json');
  const { MOTIF_IDS } = require('../types/ids');

  it('covers every motif', () => {
    expect(bodies).toHaveLength(MOTIF_IDS.length);
  });

  it.each(bodies.map((b, i) => [i, b]))(
    'body %i becomes a valid session with a known motif',
    (_i, body) => {
      const res = fromQuizBody(body, NOW);
      expect(res).not.toBeNull();
      expect(MOTIF_IDS).toContain(res!.motif_session.motif_id);
      expect(res!.motif_session.why_text.length).toBeGreaterThan(0);
    },
  );
});

describe('request side', () => {
  // Backend main, reflection_routes.py Q3Answer.
  const BACKEND_Q3 = [
    'compass',
    'mirror',
    'blocks',
    'spiral',
    'feather',
    'radiant_burst',
    'waves',
    'pyramid',
    'water_drop',
    'brick_stack',
    'sprout',
  ];
  const { MOTIF_IDS } = require('../types/ids');

  it('every app motif maps to a q3 value the backend accepts', () => {
    const sent = (MOTIF_IDS as string[]).map(
      q3 =>
        toLegacyAnswers({ q1: 'curious', q2: 'clarity', q3, q4: 'insight' }).q3,
    );
    expect([...sent].sort()).toEqual([...BACKEND_Q3].sort());
  });
});
