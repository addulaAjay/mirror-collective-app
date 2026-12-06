/**
 * TEMPORARY bridge: rr-1.1 quiz contract ↔ the backend's current V1
 * `POST /reflection/quiz`. Delete this file (and its use in client.ts) once
 * the backend returns `motif_session` with the handoff motif ids (PLAN B8).
 *
 * V1 differences it covers:
 *  - Motif ids: V1 uses radiant_burst / water_drop / brick_stack for the
 *    handoff's burst / tear / brick — in the request (q3) and the response.
 *  - Response: V1 returns `{ success, data: { session_id, motif } }` with no
 *    expiry. The 24h session (handoff §8) starts when the result arrives.
 */

import type { MotifSessionV11, QuizAnswersV11, QuizResponseV11 } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

const TO_LEGACY: Readonly<Record<string, string>> = {
  burst: 'radiant_burst',
  tear: 'water_drop',
  brick: 'brick_stack',
};

const FROM_LEGACY: Readonly<Record<string, string>> = {
  radiant_burst: 'burst',
  water_drop: 'tear',
  brick_stack: 'brick',
};

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isText(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

export function toLegacyAnswers(answers: QuizAnswersV11): QuizAnswersV11 {
  return { ...answers, q3: TO_LEGACY[answers.q3] ?? answers.q3 };
}

function isSession(v: unknown): v is MotifSessionV11 {
  return (
    isObj(v) &&
    [
      'id',
      'motif_id',
      'motif_name',
      'why_text',
      'assigned_at',
      'expires_at',
    ].every(k => isText(v[k]))
  );
}

function numberRecord(v: unknown): Record<string, number> {
  if (!isObj(v)) return {};
  return Object.fromEntries(
    Object.entries(v).filter(
      (e): e is [string, number] => typeof e[1] === 'number',
    ),
  );
}

/**
 * Returns the rr-1.1 response for either backend shape, or null when the body
 * can't be used (the caller reports a contract violation).
 */
export function fromQuizBody(
  body: unknown,
  nowMs: number,
): QuizResponseV11 | null {
  const data = isObj(body) && isObj(body.data) ? body.data : body;
  if (!isObj(data)) return null;

  if (isSession(data.motif_session)) return data as unknown as QuizResponseV11;

  const motif = data.motif;
  if (!isText(data.session_id) || !isObj(motif)) return null;
  if (
    !isText(motif.motif_id) ||
    !isText(motif.motif_name) ||
    !isText(motif.why_text)
  ) {
    return null;
  }

  const motifId = FROM_LEGACY[motif.motif_id] ?? motif.motif_id;
  return {
    motif_session: {
      id: data.session_id,
      motif_id: motifId,
      motif_name: motif.motif_name,
      why_text: motif.why_text,
      assigned_at: new Date(nowMs).toISOString(),
      expires_at: new Date(nowMs + DAY_MS).toISOString(),
    },
    icon: motifId,
    scores: numberRecord(motif.scores),
  };
}
