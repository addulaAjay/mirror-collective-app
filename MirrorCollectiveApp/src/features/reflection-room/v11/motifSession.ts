/**
 * Persisted motif session (handoff §8, §9).
 *
 * A session lasts 24h from assignment (server-provided expires_at). Entering
 * the room with a valid session opens the room directly; otherwise the user
 * goes through entry + quiz. Expiry changes the motif only — never patterns.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { MotifSessionV11 } from './types';

const KEY = 'rr.v11.motifSession';
const FIELDS: Array<keyof MotifSessionV11> = [
  'id',
  'motif_id',
  'motif_name',
  'why_text',
  'assigned_at',
  'expires_at',
];

function isMotifSession(value: unknown): value is MotifSessionV11 {
  if (value === null || typeof value !== 'object') return false;
  const o = value as Record<string, unknown>;
  return (
    FIELDS.every(f => typeof o[f] === 'string') &&
    !Number.isNaN(Date.parse(o.expires_at as string))
  );
}

export function isMotifSessionValid(
  session: MotifSessionV11,
  nowMs: number,
): boolean {
  return nowMs < Date.parse(session.expires_at);
}

export async function saveMotifSession(
  session: MotifSessionV11,
): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(session));
}

export async function clearMotifSession(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

/** The stored session if present, well-formed and not expired; else null. */
export async function loadValidMotifSession(
  nowMs: number,
): Promise<MotifSessionV11 | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isMotifSession(parsed) || !isMotifSessionValid(parsed, nowMs))
    return null;
  return parsed;
}
