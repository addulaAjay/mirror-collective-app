/**
 * One practice run's completion (handoff V1.1 §13, §14, §16 "Safety and
 * retries").
 *
 *  - The completion_event_id is generated once, when the practice opens, and
 *    is the request's idempotency key.
 *  - The request body is frozen on the first submit, so every retry is the
 *    identical request (the server treats a changed body under the same key as
 *    a conflicting reuse).
 *  - A tap while a request is in flight joins it; a tap after acceptance
 *    returns the accepted outcome. Neither sends anything.
 *  - A request that takes longer than COMPLETION_TIMEOUT_MS rejects with a
 *    `timeout` error (a slow server is not "offline"; the screen shows its
 *    generic save failure) so the user can retry; if the original then succeeds late,
 *    that success is kept and the retry sends nothing.
 *
 *  - write_in_progress (another request with this key is mid-write) is
 *    retried with the identical frozen request after the server's wait,
 *    a bounded number of times (practiceErrors.ts).
 *
 * Success is only ever reported after the server accepted the completion.
 * sendFeedback drops a vote for a completion the server no longer has.
 */

import { uuidV4 } from '@utils/uuid';

import { RRApiErrorV11, type RRClientV11 } from './client';
import { isCode, withWriteRetry, type Sleep } from './practiceErrors';
import type {
  CompletePracticeRequestV11,
  CompletePracticeResponseV11,
} from './types';

export const COMPLETION_TIMEOUT_MS = 15_000;

export interface PracticeRunContext {
  recommendation_id: string;
  snapshot_id: string;
  practice_id: string;
}

export interface PracticeCompletionOptions {
  newEventId?: () => string;
  timeoutMs?: number;
  /** Wait between write_in_progress retries (tests inject a fake). */
  sleep?: Sleep;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(new RRApiErrorV11('timeout', 'Practice completion timed out')),
      ms,
    );
    promise.then(
      value => {
        clearTimeout(timer);
        resolve(value);
      },
      err => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export class PracticeCompletion {
  readonly eventId: string;
  private readonly timeoutMs: number;
  private readonly sleep: Sleep | undefined;
  private request: CompletePracticeRequestV11 | null = null;
  private inFlight: Promise<CompletePracticeResponseV11> | null = null;
  private result: CompletePracticeResponseV11 | null = null;

  constructor(
    private readonly client: RRClientV11,
    private readonly run: PracticeRunContext,
    opts: PracticeCompletionOptions = {},
  ) {
    this.eventId = (opts.newEventId ?? uuidV4)();
    this.timeoutMs = opts.timeoutMs ?? COMPLETION_TIMEOUT_MS;
    this.sleep = opts.sleep;
  }

  /** The accepted completion, once the server has accepted it. */
  get accepted(): CompletePracticeResponseV11 | null {
    return this.result;
  }

  submit(helpful: boolean | null): Promise<CompletePracticeResponseV11> {
    if (this.result) return Promise.resolve(this.result);
    if (this.inFlight) return this.inFlight;

    const request = this.request ?? this.freeze(helpful);
    const call = withWriteRetry(() => this.client.completePractice(request), {
      sleep: this.sleep,
    }).then(res => {
      // Kept even if it arrives after the timeout fired.
      this.result = res;
      return res;
    });
    // A late rejection after a timeout has nobody listening; swallow it here
    // so it is not reported as unhandled. The caller sees the timeout.
    call.catch(() => undefined);

    const attempt = withTimeout(call, this.timeoutMs).finally(() => {
      if (this.inFlight === attempt) this.inFlight = null;
    });
    this.inFlight = attempt;
    return attempt;
  }

  private freeze(helpful: boolean | null): CompletePracticeRequestV11 {
    const request: CompletePracticeRequestV11 = Object.freeze({
      completion_event_id: this.eventId,
      recommendation_id: this.run.recommendation_id,
      snapshot_id: this.run.snapshot_id,
      practice_id: this.run.practice_id,
      source_screen: 'mirror_moment',
      helpful,
    });
    this.request = request;
    return request;
  }
}

/**
 * PATCH the helpful vote. completion_not_found means there is nothing to
 * attach it to (the completion is gone); the vote is optional, so it is
 * dropped with a log instead of surfacing an error. Anything else rethrows.
 */
export async function sendFeedback(
  client: RRClientV11,
  completionId: string,
  helpful: boolean | null,
): Promise<void> {
  try {
    await client.setFeedback(completionId, helpful);
  } catch (err) {
    if (!isCode(err, 'completion_not_found')) throw err;
    console.warn('[rr-1.1] feedback dropped: completion_not_found');
  }
}
