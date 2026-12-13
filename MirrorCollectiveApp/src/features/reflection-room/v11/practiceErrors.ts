/**
 * How the practice flow treats the B7 error codes (backend
 * practice_routes.py / practice_service.py; handoff V1.1 §13, §14).
 *
 *  - write_in_progress (409 + Retry-After): a concurrent request with the
 *    same idempotency key is mid-write. Retry the identical request with the
 *    SAME key after the wait; bounded by WRITE_RETRY_ATTEMPTS.
 *  - stale_snapshot, family_not_in_snapshot, trend_mismatch,
 *    recommendation_mismatch: what the user saw no longer matches the
 *    server. Refresh the snapshot and let the user choose again.
 *  - recommendation_not_found (on Done): the recommendation expired. Close
 *    the practice, refresh and let the user choose again, as for
 *    recommendation_mismatch; never open a different practice unasked.
 *  - completion_not_found: only the feedback route returns it, and the app
 *    no longer calls that route (Figma has no helpful question). Still a
 *    known code, so a stray one decodes instead of becoming `unknown`.
 *  - idempotency_*: the app sent a bad key. A programming error: log it and
 *    show the generic line; the next attempt starts with a new key.
 */

import { RRApiErrorV11 } from './client';
import type { RRErrorCodeV11 } from './types';

/** Total attempts (first try included) for a write_in_progress request. */
export const WRITE_RETRY_ATTEMPTS = 3;
/** Wait when the server gave no usable Retry-After moment (its default). */
export const WRITE_RETRY_DEFAULT_MS = 1000;
/** Never wait longer than this between attempts. */
export const WRITE_RETRY_MAX_MS = 5000;

export type Sleep = (ms: number) => Promise<void>;

export interface WriteRetryOptions {
  sleep?: Sleep;
  now?: () => number;
}

const realSleep: Sleep = ms => new Promise(r => setTimeout(r, ms));

const SNAPSHOT_MISMATCH: readonly RRErrorCodeV11[] = [
  'stale_snapshot',
  'family_not_in_snapshot',
  'trend_mismatch',
  'recommendation_mismatch',
];

const IDEMPOTENCY_MISUSE: readonly RRErrorCodeV11[] = [
  'idempotency_conflict',
  'idempotency_key_required',
  'invalid_idempotency_key',
  'idempotency_key_mismatch',
];

function hasCode(err: unknown, codes: readonly RRErrorCodeV11[]): boolean {
  return err instanceof RRApiErrorV11 && codes.includes(err.code);
}

/** The snapshot the user chose from is out of date: refresh, choose again. */
export function isSnapshotMismatch(err: unknown): boolean {
  return hasCode(err, SNAPSHOT_MISMATCH);
}

/** The app misused an idempotency key: a programming error. */
export function isIdempotencyMisuse(err: unknown): boolean {
  return hasCode(err, IDEMPOTENCY_MISUSE);
}

/** Logs an error that only a bug in the app can cause. */
export function logProgrammingError(err: unknown, op: string): void {
  const code = err instanceof RRApiErrorV11 ? err.code : 'unknown';
  console.warn(`[rr-1.1] programming error: ${code} from ${op}`);
}

export function isCode(err: unknown, code: RRErrorCodeV11): boolean {
  return err instanceof RRApiErrorV11 && err.code === code;
}

/** Milliseconds until `nextEligibleAt` (the Retry-After moment), capped. */
export function retryDelayMs(
  nextEligibleAt: string | null,
  now: number,
): number {
  const at = nextEligibleAt === null ? NaN : Date.parse(nextEligibleAt);
  if (Number.isNaN(at)) return WRITE_RETRY_DEFAULT_MS;
  return Math.min(Math.max(at - now, 0), WRITE_RETRY_MAX_MS);
}

/**
 * Runs `send` and, while it fails with write_in_progress, sends it again
 * after the server's wait. `send` must resend the identical request with the
 * same idempotency key. The last error is rethrown when attempts run out.
 */
export async function withWriteRetry<T>(
  send: () => Promise<T>,
  opts: WriteRetryOptions = {},
): Promise<T> {
  const sleep = opts.sleep ?? realSleep;
  const now = opts.now ?? Date.now;
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await send();
    } catch (err) {
      if (
        !isCode(err, 'write_in_progress') ||
        attempt >= WRITE_RETRY_ATTEMPTS
      ) {
        throw err;
      }
      await sleep(retryDelayMs((err as RRApiErrorV11).nextEligibleAt, now()));
    }
  }
}
