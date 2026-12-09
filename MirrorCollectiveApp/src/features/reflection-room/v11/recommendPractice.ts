/**
 * Mirror Moment practice recommendation (handoff V1.1 §9, §11, §13, §14).
 *
 *  - requestPractice turns the client's typed errors into one outcome the
 *    screen can render: the practice, a cooldown with its next eligible time,
 *    no eligible practice, a stale snapshot (refresh, then let the user
 *    choose again), an invalid request (a bad idempotency key: a bug, shown
 *    as the generic line, next attempt gets a new key) or a retryable error.
 *    write_in_progress is retried with the same key (bounded) before any of
 *    these is returned. It never throws. See practiceErrors.ts.
 *  - RecommendAttemptKeys keeps one idempotency key per attempt: a retry of
 *    the same snapshot + family reuses the key; a different family, a new
 *    snapshot or a finished run starts a new attempt.
 */

import { uuidV4 } from '@utils/uuid';

import { RRApiErrorV11, type RRClientV11 } from './client';
import {
  isIdempotencyMisuse,
  isSnapshotMismatch,
  logProgrammingError,
  withWriteRetry,
  type WriteRetryOptions,
} from './practiceErrors';
import type {
  LoopFamily,
  RecommendPracticeRequestV11,
  RecommendPracticeResponseV11,
} from './types';

export type RecommendOutcome =
  | { kind: 'practice'; recommendation: RecommendPracticeResponseV11 }
  | { kind: 'cooldown'; nextEligibleAt: string | null }
  | { kind: 'no_practice' }
  | { kind: 'stale' }
  | { kind: 'invalid_request' }
  | { kind: 'error' };

export async function requestPractice(
  client: RRClientV11,
  req: RecommendPracticeRequestV11,
  idempotencyKey: string,
  retry: WriteRetryOptions = {},
): Promise<RecommendOutcome> {
  try {
    const recommendation = await withWriteRetry(
      () => client.recommendPractice(req, idempotencyKey),
      retry,
    );
    // Never show a practice for a family the user did not choose (§11).
    if (recommendation.loop_family !== req.loop_family) {
      return { kind: 'error' };
    }
    return { kind: 'practice', recommendation };
  } catch (err) {
    return outcomeForError(err);
  }
}

function outcomeForError(err: unknown): RecommendOutcome {
  if (!(err instanceof RRApiErrorV11)) return { kind: 'error' };
  if (isSnapshotMismatch(err)) return { kind: 'stale' };
  if (isIdempotencyMisuse(err)) {
    logProgrammingError(err, 'POST /echo/recommend-practice');
    return { kind: 'invalid_request' };
  }
  switch (err.code) {
    case 'cooldown_active':
      return { kind: 'cooldown', nextEligibleAt: err.nextEligibleAt };
    case 'no_eligible_practice':
      return { kind: 'no_practice' };
    default:
      return { kind: 'error' };
  }
}

export class RecommendAttemptKeys {
  private current: { scope: string; key: string } | null = null;

  constructor(private readonly newKey: () => string = uuidV4) {}

  keyFor(snapshotId: string, family: LoopFamily): string {
    const scope = `${snapshotId}|${family}`;
    if (this.current?.scope !== scope) {
      this.current = { scope, key: this.newKey() };
    }
    return this.current.key;
  }

  reset(): void {
    this.current = null;
  }
}

// ── Next eligible time, in the user's local time ──────────────────────────

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfLocalDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function clockTime(d: Date): string {
  const h24 = d.getHours();
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${h12}:${mm} ${h24 < 12 ? 'AM' : 'PM'}`;
}

/** "today at 9:05 PM", "tomorrow at 12:30 AM", "Tuesday at 10:00 AM". */
export function formatNextEligible(
  iso: string | null,
  now: Date,
): string | null {
  if (iso === null) return null;
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return null;
  const days = Math.round(
    (startOfLocalDay(at) - startOfLocalDay(now)) / DAY_MS,
  );
  const day =
    days <= 0 ? 'today' : days === 1 ? 'tomorrow' : WEEKDAYS[at.getDay()];
  return `${day} at ${clockTime(at)}`;
}
