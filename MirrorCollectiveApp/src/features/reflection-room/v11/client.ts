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
import { fromQuizBody, toLegacyAnswers } from './legacyQuizBridge';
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
  error?: unknown;
  message?: unknown;
  next_eligible_at?: unknown;
}

function fromEnvelope(body: ErrorEnvelope): RRApiErrorV11 {
  const raw = String(body.error);
  const code = (KNOWN_CODES as readonly string[]).includes(raw)
    ? (raw as RRErrorCodeV11)
    : 'unknown';
  const message = typeof body.message === 'string' ? body.message : raw;
  const next =
    typeof body.next_eligible_at === 'string' ? body.next_eligible_at : null;
  return new RRApiErrorV11(code, message, next);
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

/** BaseApiService returns 4xx bodies instead of throwing; detect the envelope. */
function unwrap<T>(body: unknown, op: string): T {
  if (body == null)
    throw new RRApiErrorV11('unknown', `Empty response for ${op}`);
  const env = body as ErrorEnvelope;
  if (typeof env.error === 'string' && env.error.length > 0)
    throw fromEnvelope(env);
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
    // TEMPORARY: legacyQuizBridge speaks the backend's V1 quiz until it
    // serves rr-1.1 (PLAN B8). Passes an rr-1.1 response through unchanged.
    const body = await this.call<unknown>(op, () =>
      this.post(EP.QUIZ, { answers: toLegacyAnswers(answers) }, true, {
        'X-User-Timezone': getDeviceTimezone(),
        'Idempotency-Key': uuidV4(),
      }),
    );
    const res = fromQuizBody(body, Date.now());
    if (res === null) {
      throw new RRApiErrorV11(
        'contract_violation',
        `Unexpected ${op} response`,
      );
    }
    return res;
  }

  recommendPractice(
    req: RecommendPracticeRequestV11,
    idempotencyKey: string,
  ): Promise<RecommendPracticeResponseV11> {
    return this.call('POST /echo/recommend-practice', () =>
      this.post(EP.RECOMMEND_PRACTICE, req, true, {
        'Idempotency-Key': idempotencyKey,
      }),
    );
  }

  completePractice(
    req: CompletePracticeRequestV11,
  ): Promise<CompletePracticeResponseV11> {
    return this.call('POST /practice/complete', () =>
      this.post(EP.PRACTICE_COMPLETE, req, true, {
        'Idempotency-Key': req.completion_event_id,
      }),
    );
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
    return {
      recommendation_id: `rec_mock_${req.loop_family}`,
      snapshot_id: req.snapshot_id,
      loop_family: req.loop_family,
      trend_state: req.trend_state,
      config_version: 'rr-1.1',
      practice: {
        id: 'MOCK1',
        title: 'Name one thing',
        type: 'grounding',
        duration_sec: 60,
        steps: ['Pause.', 'Name one thing that matters most right now.'],
      },
    };
  }

  async completePractice(
    req: CompletePracticeRequestV11,
  ): Promise<CompletePracticeResponseV11> {
    await this.wait();
    this.maybeFail();
    return {
      completion_id: `cmp_${req.completion_event_id}`,
      completed_at: new Date().toISOString(),
    };
  }

  async setFeedback(
    _completionId: string,
    _helpful: boolean | null,
  ): Promise<void> {
    await this.wait();
    this.maybeFail();
  }
}
