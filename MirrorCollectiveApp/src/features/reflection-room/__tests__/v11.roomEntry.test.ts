/**
 * Room entry (handoff §8–9): a valid 24h motif session opens the room;
 * none/expired shows entry + quiz. The session is saved only after a
 * successful quiz; a failed retake keeps the previous one.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { MockRRClientV11, RRApiErrorV11 } from '../v11/client';
import { saveMotifSession } from '../v11/motifSession';
import { resolveRoomEntry, submitQuiz, toJourneyMotif } from '../v11/roomEntry';
import type { MotifSessionV11 } from '../v11/types';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const session: MotifSessionV11 = {
  id: 'motif_1',
  motif_id: 'spiral',
  motif_name: 'Spiral',
  why_text: 'Growth isn’t linear. Each return brings deeper understanding.',
  assigned_at: '2026-09-28T12:00:00Z',
  expires_at: '2026-09-29T12:00:00Z',
};
const at = (iso: string) => Date.parse(iso);
const ANSWERS = {
  q1: 'curious',
  q2: 'inspiration',
  q3: 'spiral',
  q4: 'insight',
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('resolveRoomEntry', () => {
  it('opens the room while the session is valid', async () => {
    await saveMotifSession(session);
    expect(await resolveRoomEntry(at('2026-09-29T11:00:00Z'))).toEqual({
      kind: 'room',
      session,
    });
  });

  it('shows entry when there is no session or it expired', async () => {
    expect(await resolveRoomEntry(at('2026-09-28T13:00:00Z'))).toEqual({
      kind: 'entry',
    });
    await saveMotifSession(session);
    expect(await resolveRoomEntry(at('2026-09-29T12:00:00Z'))).toEqual({
      kind: 'entry',
    });
  });

  it('treats an unknown motif id as no session', async () => {
    await saveMotifSession({ ...session, motif_id: 'radiant_burst' });
    expect(await resolveRoomEntry(at('2026-09-28T13:00:00Z'))).toEqual({
      kind: 'entry',
    });
  });
});

describe('submitQuiz', () => {
  it('saves the new session only after success', async () => {
    const result = await submitQuiz(
      new MockRRClientV11({ latencyMs: 0 }),
      ANSWERS,
    );
    expect(result.ok).toBe(true);
    const entry = await resolveRoomEntry(Date.now());
    expect(entry.kind).toBe('room');
  });

  it('keeps the previous session when a retake fails', async () => {
    await saveMotifSession(session);
    const failing = new MockRRClientV11({
      latencyMs: 0,
      failWith: 'invalid_quiz_answer',
    });
    const result = await submitQuiz(failing, ANSWERS);
    expect(result).toEqual({ ok: false, code: 'invalid_quiz_answer' });
    expect(await resolveRoomEntry(at('2026-09-28T13:00:00Z'))).toEqual({
      kind: 'room',
      session,
    });
  });

  it('reports non-API failures as unknown', async () => {
    const broken = new MockRRClientV11({ latencyMs: 0 });
    jest.spyOn(broken, 'postQuiz').mockRejectedValue(new Error('boom'));
    expect(await submitQuiz(broken, ANSWERS)).toEqual({
      ok: false,
      code: 'unknown',
    });
  });

  it('rejects a response with an unknown motif id', async () => {
    const mock = new MockRRClientV11({ latencyMs: 0 });
    const result = await submitQuiz(mock, { ...ANSWERS, q3: 'unicorn' });
    expect(result).toEqual({ ok: false, code: 'contract_violation' });
    expect(RRApiErrorV11).toBeDefined();
  });
});

describe('toJourneyMotif', () => {
  it('maps a v1.1 session onto the payload the room screens read', () => {
    const m = toJourneyMotif(session);
    expect(m.motif_id).toBe('spiral');
    expect(m.motif_name).toBe('Spiral');
    expect(m.why_text).toBe(session.why_text);
    expect(m.override_allowed).toBe(false);
  });
});
