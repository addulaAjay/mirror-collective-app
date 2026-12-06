/**
 * Reflection Room entry rules (handoff V1.1 §8–9).
 *
 *  - A valid motif session (24h from assignment) opens the room directly.
 *  - No session, an expired one, or one with an unknown motif → entry + quiz.
 *  - A quiz result is saved only after successful assignment, so an abandoned
 *    or failed retake (Recalibrate) keeps the previous session.
 *
 * `toJourneyMotif` bridges to JourneyContext, which the room screens still
 * read; it goes away when those screens move to the rr-1.1 store.
 */

import type { MotifPayload } from '../api/types';
import { MOTIF_IDS, type MotifId } from '../types/ids';

import { RRApiErrorV11, type RRClientV11 } from './client';
import { loadValidMotifSession, saveMotifSession } from './motifSession';
import type { MotifSessionV11, QuizAnswersV11, RRErrorCodeV11 } from './types';

export type RoomEntry =
  | { kind: 'room'; session: MotifSessionV11 }
  | { kind: 'entry' };

export type QuizSubmitResult =
  | { ok: true; session: MotifSessionV11 }
  | { ok: false; code: RRErrorCodeV11 };

function isKnownMotif(id: string): id is MotifId {
  return (MOTIF_IDS as readonly string[]).includes(id);
}

export async function resolveRoomEntry(nowMs: number): Promise<RoomEntry> {
  const session = await loadValidMotifSession(nowMs);
  if (session === null || !isKnownMotif(session.motif_id))
    return { kind: 'entry' };
  return { kind: 'room', session };
}

export async function submitQuiz(
  client: RRClientV11,
  answers: QuizAnswersV11,
): Promise<QuizSubmitResult> {
  try {
    const { motif_session: session } = await client.postQuiz(answers);
    if (!isKnownMotif(session.motif_id))
      return { ok: false, code: 'contract_violation' };
    await saveMotifSession(session);
    return { ok: true, session };
  } catch (err) {
    return {
      ok: false,
      code: err instanceof RRApiErrorV11 ? err.code : 'unknown',
    };
  }
}

export function toJourneyMotif(session: MotifSessionV11): MotifPayload {
  if (!isKnownMotif(session.motif_id)) {
    throw new Error(`unknown motif id ${session.motif_id}`);
  }
  return {
    motif_id: session.motif_id,
    motif_name: session.motif_name,
    icon: session.motif_id,
    element: '',
    tone_tag: '',
    why_text: session.why_text,
    room_skin: session.motif_id,
    scores: {},
    explanation: [],
    override_allowed: false,
  };
}
