/**
 * Mirror Pledge pledge-1.0 clients.
 *
 *  - Auth, retries and the 401/403 side effects come from BaseApiService,
 *    as in the Reflection Room client (src/features/reflection-room/v11).
 *  - Backend failures become `PledgeApiError` with a typed `code`; screens
 *    branch on the code, never on message text. Unknown codes → 'unknown'.
 *  - Bodies are validated by parseState; invalid data is a
 *    `contract_violation` error, never shown.
 */

import { API_CONFIG } from '@constants/config';
import { BaseApiService } from '@services/api/base';

import {
  PLEDGE_STATE_FIXTURES,
  PLEDGE_VOTE_FIXTURES,
  type PledgeFixtureName,
} from './fixtures';
import {
  PledgeContractError,
  parsePledgeState,
  parseVoteResponse,
  tryParseVote,
} from './parseState';
import {
  PLEDGE_ERROR_CODES,
  type PledgeErrorCode,
  type PledgeServerErrorCode,
  type PledgeState,
  type PledgeVote,
  type PledgeVoteResponse,
} from './types';

export interface PledgeClient {
  getState(): Promise<PledgeState>;
  /** `idempotencyKey` is sent as `Idempotency-Key`; reuse it on retry. */
  castVote(
    cycleId: string,
    causeId: string,
    idempotencyKey: string,
  ): Promise<PledgeVoteResponse>;
}

// ── Errors ────────────────────────────────────────────────────────────────

export class PledgeApiError extends Error {
  constructor(
    readonly code: PledgeErrorCode,
    message: string,
    readonly status: number | null = null,
    /** The stored vote, on `already_voted`. */
    readonly myVote: PledgeVote | null = null,
  ) {
    super(message);
    this.name = 'PledgeApiError';
  }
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

function knownCode(raw: string | null): PledgeServerErrorCode | null {
  return raw !== null && (PLEDGE_ERROR_CODES as readonly string[]).includes(raw)
    ? (raw as PledgeServerErrorCode)
    : null;
}

function statusOf(body: Obj): number | null {
  return typeof body.statusCode === 'number' ? body.statusCode : null;
}

/**
 * Reads the error envelope. Accepted forms (as for the practice routes):
 *  - `{ error: <code>, message, my_vote? }`
 *  - `{ success: false, error: <message>, errorCode: <code> }`
 *  - `{ error: { code, message } }`
 */
export function decodePledgeError(body: unknown): PledgeApiError {
  const env = asObj(body) ?? {};
  const nested = asObj(env.error);
  const errorText = typeof env.error === 'string' ? env.error : null;
  const code =
    knownCode(firstString(env.errorCode, env.code, nested?.code)) ??
    knownCode(errorText) ??
    'unknown';
  const message =
    firstString(env.message, nested?.message, errorText) ??
    `pledge-1.0 error ${code}`;
  return new PledgeApiError(
    code,
    message,
    statusOf(env),
    code === 'already_voted'
      ? tryParseVote(env.my_vote ?? nested?.my_vote)
      : null,
  );
}

function isErrorBody(body: Obj): boolean {
  if (typeof body.error === 'string' && body.error.length > 0) return true;
  if (asObj(body.error) !== null) return true;
  if (body.success === false) return true;
  const status = statusOf(body);
  return status !== null && status >= 400;
}

/** Device could not reach the server (see RR client isUnreachable). */
function isUnreachable(err: unknown): boolean {
  const e = err as { message?: unknown; status?: unknown } | null;
  if (e?.status === 'NetworkError') return true;
  return (
    err instanceof TypeError &&
    typeof e?.message === 'string' &&
    e.message.includes('Network request failed')
  );
}

function toPledgeError(err: unknown, op: string): PledgeApiError {
  if (err instanceof PledgeApiError) return err;
  if (err instanceof PledgeContractError) {
    if (__DEV__) console.warn(`[pledge-1.0] contract fault in ${op}`);
    return new PledgeApiError('contract_violation', err.message);
  }
  const e = err as { message?: unknown; status?: unknown } | null;
  const message = typeof e?.message === 'string' ? e.message : `${op} failed`;
  const status = typeof e?.status === 'number' ? e.status : null;
  return new PledgeApiError(
    isUnreachable(err) ? 'network_error' : 'unknown',
    message,
    status,
  );
}

/** BaseApiService returns 4xx bodies instead of throwing; detect them. */
function unwrap(body: unknown, op: string): unknown {
  const o = asObj(body);
  if (o === null) {
    throw new PledgeApiError('unknown', `Empty response for ${op}`);
  }
  if (isErrorBody(o)) throw decodePledgeError(o);
  return o;
}

// ── Real client ───────────────────────────────────────────────────────────

const EP = API_CONFIG.ENDPOINTS.PLEDGE;

export class RealPledgeClient extends BaseApiService implements PledgeClient {
  private async call<T>(
    op: string,
    run: () => Promise<unknown>,
    parse: (body: unknown) => T,
  ): Promise<T> {
    try {
      return parse(unwrap(await run(), op));
    } catch (err) {
      throw toPledgeError(err, op);
    }
  }

  getState(): Promise<PledgeState> {
    return this.call(
      'GET /pledge/state',
      () => this.get(EP.STATE, true),
      parsePledgeState,
    );
  }

  castVote(
    cycleId: string,
    causeId: string,
    idempotencyKey: string,
  ): Promise<PledgeVoteResponse> {
    const path = EP.VOTES.replace('{cycle_id}', encodeURIComponent(cycleId));
    return this.call(
      'POST /pledge/cycles/{id}/votes',
      () =>
        this.post(path, { cause_id: causeId }, true, {
          'Idempotency-Key': idempotencyKey,
        }),
      parseVoteResponse,
    );
  }
}

// ── Mock client (__DEV__ simulator QA and tests) ─────────────────────────

type VoteErrorFixture = keyof typeof PLEDGE_VOTE_FIXTURES.errors;

/**
 * How the mock answers POST votes:
 *  - 'accept' (default) behaves like the server: records the vote; a retry
 *    of the same cause replays 200, another cause gets 409 already_voted;
 *    outside voting_open → voting_not_open / voting_closed; an unknown
 *    cause → invalid_cause.
 *  - a contract error code: always answers with that fixture error.
 *  - 'network_error': the request never reaches the server.
 *  - 'network_once': the first request fails like that, then 'accept'.
 */
export type MockVoteBehavior =
  | 'accept'
  | VoteErrorFixture
  | 'network_error'
  | 'network_once';

export interface MockPledgeOptions {
  scenario?: PledgeFixtureName;
  latencyMs?: number;
  voteBehavior?: MockVoteBehavior;
  /** Alias of `voteBehavior` for a contract error (kept for A1 callers). */
  failWith?: VoteErrorFixture;
}

function fixtureError(code: VoteErrorFixture): PledgeApiError {
  const { status, body } = PLEDGE_VOTE_FIXTURES.errors[code];
  return decodePledgeError({ ...body, statusCode: status });
}

export class MockPledgeClient implements PledgeClient {
  private readonly scenario: PledgeFixtureName;
  private readonly latencyMs: number;
  private readonly voteBehavior: MockVoteBehavior;
  private storedVote: PledgeVote | null;
  private networkFailuresLeft: number;

  constructor(opts: MockPledgeOptions = {}) {
    this.scenario = opts.scenario ?? 'voting_open_not_voted';
    this.latencyMs = opts.latencyMs ?? 300;
    this.voteBehavior = opts.voteBehavior ?? opts.failWith ?? 'accept';
    this.storedVote = this.fixtureState().my_vote;
    this.networkFailuresLeft = this.voteBehavior === 'network_once' ? 1 : 0;
  }

  private fixtureState(): PledgeState {
    // The same parser as the real client, so the mock cannot drift.
    return parsePledgeState(PLEDGE_STATE_FIXTURES[this.scenario]);
  }

  private async wait(): Promise<void> {
    if (this.latencyMs > 0) {
      await new Promise(r => setTimeout(r, this.latencyMs));
    }
  }

  async getState(): Promise<PledgeState> {
    await this.wait();
    const state = this.fixtureState();
    return state.cycle ? { ...state, my_vote: this.storedVote } : state;
  }

  private accept(causeId: string): PledgeVoteResponse {
    const state = this.fixtureState();
    if (state.phase === 'upcoming' || state.phase === 'no_cycle') {
      throw fixtureError('voting_not_open');
    }
    if (state.phase !== 'voting_open') throw fixtureError('voting_closed');
    if (!state.cycle?.candidates.some(c => c.cause_id === causeId)) {
      throw fixtureError('invalid_cause');
    }
    if (this.storedVote && this.storedVote.cause_id !== causeId) {
      throw new PledgeApiError(
        'already_voted',
        'You have already voted in this cycle',
        409,
        this.storedVote,
      );
    }
    const created = this.storedVote === null;
    this.storedVote = this.storedVote ?? {
      cause_id: causeId,
      created_at: new Date().toISOString(),
    };
    return parseVoteResponse({ vote: this.storedVote, created });
  }

  async castVote(
    _cycleId: string,
    causeId: string,
    _idempotencyKey: string,
  ): Promise<PledgeVoteResponse> {
    await this.wait();
    const behavior = this.voteBehavior;
    if (behavior === 'network_error' || this.networkFailuresLeft > 0) {
      this.networkFailuresLeft = Math.max(0, this.networkFailuresLeft - 1);
      throw new PledgeApiError('network_error', 'Network request failed');
    }
    if (behavior === 'accept' || behavior === 'network_once') {
      return this.accept(causeId);
    }
    const err = fixtureError(behavior);
    if (err.code === 'already_voted' && err.myVote) {
      this.storedVote = err.myVote;
    }
    throw err;
  }
}
