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
 *    network_error so the user can retry; if the original then succeeds late,
 *    that success is kept and the retry sends nothing.
 *
 * Success is only ever reported after the server accepted the completion.
 */

import { uuidV4 } from '@utils/uuid';

import { RRApiErrorV11, type RRClientV11 } from './client';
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
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new RRApiErrorV11('network_error', 'Practice completion timed out'),
        ),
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
  }

  /** The accepted completion, once the server has accepted it. */
  get accepted(): CompletePracticeResponseV11 | null {
    return this.result;
  }

  submit(helpful: boolean | null): Promise<CompletePracticeResponseV11> {
    if (this.result) return Promise.resolve(this.result);
    if (this.inFlight) return this.inFlight;

    const request = this.request ?? this.freeze(helpful);
    const call = this.client.completePractice(request).then(res => {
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
