/**
 * Reads the rr-1.1 `POST /reflection/quiz` response (handoff V1.1 §8–9).
 *
 * The backend wraps it as `{ success, data: { motif_session, icon, scores,
 * …V1 fields } }`. Only the rr-1.1 fields are kept; the V1 `motif` block is
 * ignored. Returns null when the body has no usable motif session, so the
 * caller reports a contract violation instead of showing bad data.
 */

import { MOTIF_IDS } from '../types/ids';

import type { MotifSessionV11, QuizResponseV11 } from './types';

type Obj = Record<string, unknown>;

const SESSION_KEYS = [
  'id',
  'motif_id',
  'motif_name',
  'why_text',
  'assigned_at',
  'expires_at',
] as const;

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isText(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

function toSession(v: unknown): MotifSessionV11 | null {
  if (!isObj(v) || !SESSION_KEYS.every(k => isText(v[k]))) return null;
  if (!(MOTIF_IDS as readonly string[]).includes(v.motif_id as string)) {
    return null;
  }
  if (
    Number.isNaN(Date.parse(v.assigned_at as string)) ||
    Number.isNaN(Date.parse(v.expires_at as string))
  ) {
    return null;
  }
  return {
    id: v.id as string,
    motif_id: v.motif_id as string,
    motif_name: v.motif_name as string,
    why_text: v.why_text as string,
    assigned_at: v.assigned_at as string,
    expires_at: v.expires_at as string,
  };
}

function numberRecord(v: unknown): Record<string, number> {
  if (!isObj(v)) return {};
  return Object.fromEntries(
    Object.entries(v).filter(
      (e): e is [string, number] => typeof e[1] === 'number',
    ),
  );
}

export function parseQuizResponse(body: unknown): QuizResponseV11 | null {
  const data = isObj(body) && isObj(body.data) ? body.data : body;
  if (!isObj(data)) return null;
  const session = toSession(data.motif_session);
  if (session === null) return null;
  return {
    motif_session: session,
    icon: isText(data.icon) ? data.icon : session.motif_id,
    scores: numberRecord(data.scores),
  };
}
