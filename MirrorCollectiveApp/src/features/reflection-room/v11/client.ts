/**
 * Reflection Room rr-1.1 clients (handoff V1.1 §13).
 *
 *  - Every write carries an `Idempotency-Key`. Callers that may retry
 *    (recommend, complete) pass their own key so a retry reuses it.
 *  - Backend failures become `RRApiErrorV11` with a typed `code`; screens
 *    branch on the code, never on message text.
 *  - Snapshots are validated by parseSnapshot; invalid data is a
 *    `contract_violation` error, never shown.
 *
 * The mock serves the backend-generated fixtures in ./__fixtures__.
 */

import { API_CONFIG } from '@constants/config';
import { BaseApiService } from '@services/api/base';
import { uuidV4 } from '@utils/uuid';

import { getDeviceTimezone } from '../utils/timezone';

import agencyLow from './__fixtures__/agency_low.json';
import analysisPending from './__fixtures__/analysis_pending.json';
import firstObservation from './__fixtures__/first_observation.json';
import fourMixed from './__fixtures__/four_mixed.json';
import insufficientEvidence from './__fixtures__/insufficient_evidence.json';
import noActive from './__fixtures__/no_active.json';
import section6 from './__fixtures__/section6_rising_high.json';
import sixFamilies from './__fixtures__/six_families.json';
import stale from './__fixtures__/stale.json';
import { mockPracticeFor } from './mockPractices';
import { parseCompleteResponse, parseRecommendResponse } from './parsePractice';
import { parseQuizResponse } from './parseQuizResponse';
import { SnapshotContractError, parseSnapshot } from './parseSnapshot';
import type {
  CompletePracticeRequestV11,
  CompletePracticeResponseV11,
  QuizAnswersV11,
  QuizResponseV11,
  RecommendPracticeRequestV11,
  RecommendPracticeResponseV11,
  RRErrorCodeV11,
  SnapshotV11,
} from './types';

export interface RRClientV11 {
  getSnapshot(): Promise<SnapshotV11>;
  postQuiz(answers: QuizAnswersV11): Promise<QuizResponseV11>;
  recommendPractice(
    req: RecommendPracticeRequestV11,
    idempotencyKey: string,
  ): Promise<RecommendPracticeResponseV11>;
  /** Uses `completion_event_id` as the idempotency key. */
  completePractice(
    req: CompletePracticeRequestV11,
  ): Promise<CompletePracticeResponseV11>;
  setFeedback(completionId: string, helpful: boolean | null): Promise<void>;
}

// ── Errors ────────────────────────────────────────────────────────────────

const KNOWN_CODES: readonly RRErrorCodeV11[] = [
  'stale_snapshot',
  'cooldown_active',
  'no_eligible_practice',
  'invalid_quiz_answer',
];

export class RRApiErrorV11 extends Error {
  constructor(
    readonly code: RRErrorCodeV11,
    message: string,
    readonly nextEligibleAt: string | null = null,
  ) {
    super(message);
    this.name = 'RRApiErrorV11';
  }
}

interface ErrorEnvelope {
  success?: unknown;
  error?: unknown;
  errorCode?: unknown;
  code?: unknown;
  message?: unknown;
  next_eligible_at?: unknown;
  details?: unknown;
}

type Obj = Record<string, unknown>;

function asObj(v: unknown): Obj | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Obj)
    : null;
}

function firstString(...values: unknown[]): string | null {
  for (const v of values) {
    if (typeof v === 'string' && v.length > 0) return v;
  }
  return null;
}

function knownCode(raw: string | null): RRErrorCodeV11 | null {
  return raw !== null && (KNOWN_CODES as readonly string[]).includes(raw)
    ? (raw as RRErrorCodeV11)
    : null;
}

/**
 * Reads the backend error envelope. Accepted forms (see the shared
 * __fixtures__/error_*.json):
 *  - `{ success: false, error: <message>, errorCode: <code>, next_eligible_at }`
 *    (the backend's BaseAPIException envelope);
 *  - `{ error: { code, message, next_eligible_at } }`;
 *  - `{ error: <code>, message, next_eligible_at }`.
 * `next_eligible_at` may also sit in `details`.
 */
function fromEnvelope(body: ErrorEnvelope): RRApiErrorV11 {
  const nested = asObj(body.error);
  const details = asObj(body.details);
  const errorText = typeof body.error === 'string' ? body.error : null;
  const code =
    knownCode(firstString(body.errorCode, body.code, nested?.code)) ??
    knownCode(errorText) ??
    'unknown';
  const message =
    firstString(body.message, nested?.message, errorText) ??
    `rr-1.1 error ${code}`;
  const next = firstString(
    body.next_eligible_at,
    nested?.next_eligible_at,
    details?.next_eligible_at,
  );
  return new RRApiErrorV11(code, message, next);
}

function isErrorEnvelope(env: ErrorEnvelope): boolean {
  if (typeof env.error === 'string' && env.error.length > 0) return true;
  if (asObj(env.error) !== null) return true;
  return env.success === false;
}

function toRRError(err: unknown, op: string): RRApiErrorV11 {
  if (err instanceof RRApiErrorV11) return err;
  if (err instanceof SnapshotContractError) {
    return new RRApiErrorV11('contract_violation', err.message);
  }
  const e = err as { message?: unknown; status?: unknown };
  const message = typeof e?.message === 'string' ? e.message : `${op} failed`;
  const network = e?.status === undefined || e?.status === 0;
  return new RRApiErrorV11(network ? 'network_error' : 'unknown', message);
}

/** §14: reject the invalid payload and log a contract fault. */
function contractFault(op: string): RRApiErrorV11 {
  if (__DEV__) {
    console.warn(`[rr-1.1] contract fault: unexpected ${op} response`);
  }
  return new RRApiErrorV11('contract_violation', `Unexpected ${op} response`);
}

/** BaseApiService returns 4xx bodies instead of throwing; detect the envelope. */
function unwrap<T>(body: unknown, op: string): T {
  if (body == null)
    throw new RRApiErrorV11('unknown', `Empty response for ${op}`);
  const env = body as ErrorEnvelope;
  if (isErrorEnvelope(env)) throw fromEnvelope(env);
  return body as T;
}

// ── Real client ───────────────────────────────────────────────────────────

const EP = API_CONFIG.ENDPOINTS.REFLECTION_ROOM;

export class RealRRClientV11 extends BaseApiService implements RRClientV11 {
  private async call<T>(op: string, run: () => Promise<unknown>): Promise<T> {
    try {
      return unwrap<T>(await run(), op);
    } catch (err) {
      throw toRRError(err, op);
    }
  }

  async getSnapshot(): Promise<SnapshotV11> {
    const op = 'GET /echo/snapshot';
    const body = await this.call<unknown>(op, () =>
      this.get(EP.SNAPSHOT, true),
    );
    try {
      return parseSnapshot(body);
    } catch (err) {
      throw toRRError(err, op);
    }
  }

  async postQuiz(answers: QuizAnswersV11): Promise<QuizResponseV11> {
    const op = 'POST /reflection/quiz';
    const body = await this.call<unknown>(op, () =>
      this.post(EP.QUIZ, { answers }, true, {
        'X-User-Timezone': getDeviceTimezone(),
        'Idempotency-Key': uuidV4(),
      }),
    );
    const res = parseQuizResponse(body);
    if (res === null) throw contractFault(op);
    return res;
  }

  async recommendPractice(
    req: RecommendPracticeRequestV11,
    idempotencyKey: string,
  ): Promise<RecommendPracticeResponseV11> {
    const op = 'POST /echo/recommend-practice';
    const body = await this.call<unknown>(op, () =>
      this.post(EP.RECOMMEND_PRACTICE, req, true, {
        'Idempotency-Key': idempotencyKey,
      }),
    );
    const res = parseRecommendResponse(body);
    if (res === null) throw contractFault(op);
    return res;
  }

  async completePractice(
    req: CompletePracticeRequestV11,
  ): Promise<CompletePracticeResponseV11> {
    const op = 'POST /practice/complete';
    const body = await this.call<unknown>(op, () =>
      this.post(EP.PRACTICE_COMPLETE, req, true, {
        'Idempotency-Key': req.completion_event_id,
      }),
    );
    // No completion_id → not confirmed as recorded; never report success.
    const res = parseCompleteResponse(body);
    if (res === null) throw contractFault(op);
    return res;
  }

  async setFeedback(
    completionId: string,
    helpful: boolean | null,
  ): Promise<void> {
    const path = EP.PRACTICE_FEEDBACK.replace(
      '{completion_id}',
      encodeURIComponent(completionId),
    );
    await this.call('PATCH /practice/completions/{id}/feedback', () =>
      this.makeRequest(path, 'PATCH', { helpful }, true),
    );
  }
}

// ── Mock client ───────────────────────────────────────────────────────────

export const MOCK_SCENARIOS = {
  section6_rising_high: section6,
  first_observation: firstObservation,
  four_mixed: fourMixed,
  six_families: sixFamilies,
  agency_low: agencyLow,
  insufficient_evidence: insufficientEvidence,
  stale,
  no_active: noActive,
  analysis_pending: analysisPending,
} as const;
export type MockScenario = keyof typeof MOCK_SCENARIOS;

export interface MockOptions {
  scenario?: MockScenario;
  latencyMs?: number;
  /** Make every write fail with this code (for exercising error states). */
  failWith?: RRErrorCodeV11;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export class MockRRClientV11 implements RRClientV11 {
  private readonly scenario: MockScenario;
  private readonly latencyMs: number;
  private readonly failWith: RRErrorCodeV11 | undefined;

  constructor(opts: MockOptions = {}) {
    this.scenario = opts.scenario ?? 'section6_rising_high';
    this.latencyMs = opts.latencyMs ?? 300;
    this.failWith = opts.failWith;
  }

  private async wait(): Promise<void> {
    if (this.latencyMs > 0)
      await new Promise(r => setTimeout(r, this.latencyMs));
  }

  private maybeFail(): void {
    if (this.failWith) {
      throw new RRApiErrorV11(
        this.failWith,
        `mock ${this.failWith}`,
        this.failWith === 'cooldown_active'
          ? new Date(Date.now() + DAY_MS / 2).toISOString()
          : null,
      );
    }
  }

  async getSnapshot(): Promise<SnapshotV11> {
    await this.wait();
    return parseSnapshot(MOCK_SCENARIOS[this.scenario]);
  }

  async postQuiz(answers: QuizAnswersV11): Promise<QuizResponseV11> {
    await this.wait();
    this.maybeFail();
    const now = new Date();
    return {
      motif_session: {
        id: `motif_mock_${now.getTime()}`,
        motif_id: answers.q3,
        motif_name: answers.q3.charAt(0).toUpperCase() + answers.q3.slice(1),
        why_text: 'A mock motif for local development.',
        assigned_at: now.toISOString(),
        expires_at: new Date(now.getTime() + DAY_MS).toISOString(),
      },
      icon: answers.q3,
      scores: { [answers.q3]: 1 },
    };
  }

  async recommendPractice(
    req: RecommendPracticeRequestV11,
    _idempotencyKey: string,
  ): Promise<RecommendPracticeResponseV11> {
    await this.wait();
    this.maybeFail();
    // Same wire shape as the shared fixture, read by the same parser as the
    // real client, so the mock cannot drift from the contract.
    const res = parseRecommendResponse({
      success: true,
      data: {
        recommendation_id: `rec_mock_${req.loop_family}`,
        snapshot_id: req.snapshot_id,
        loop_family: req.loop_family,
        trend_state: req.trend_state,
        config_version: 'rr-1.1',
        practice: mockPracticeFor(req.loop_family, req.trend_state),
      },
    });
    if (res === null) throw contractFault('mock recommend-practice');
    return res;
  }

  async completePractice(
    req: CompletePracticeRequestV11,
  ): Promise<CompletePracticeResponseV11> {
    await this.wait();
    this.maybeFail();
    const res = parseCompleteResponse({
      success: true,
      data: {
        completion_id: `cmp_${req.completion_event_id}`,
        completed_at: new Date().toISOString(),
      },
    });
    if (res === null) throw contractFault('mock practice/complete');
    return res;
  }

  async setFeedback(
    _completionId: string,
    _helpful: boolean | null,
  ): Promise<void> {
    await this.wait();
    this.maybeFail();
  }
}
