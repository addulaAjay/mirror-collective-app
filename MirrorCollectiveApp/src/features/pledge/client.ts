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

export interface MockPledgeOptions {
  scenario?: PledgeFixtureName;
  latencyMs?: number;
  /** Make every vote fail with this contract error. */
  failWith?: keyof typeof PLEDGE_VOTE_FIXTURES.errors;
}

export class MockPledgeClient implements PledgeClient {
  private readonly scenario: PledgeFixtureName;
  private readonly latencyMs: number;
  private readonly failWith: MockPledgeOptions['failWith'];

  constructor(opts: MockPledgeOptions = {}) {
    this.scenario = opts.scenario ?? 'voting_open_not_voted';
    this.latencyMs = opts.latencyMs ?? 300;
    this.failWith = opts.failWith;
  }

  private async wait(): Promise<void> {
    if (this.latencyMs > 0) {
      await new Promise(r => setTimeout(r, this.latencyMs));
    }
  }

  async getState(): Promise<PledgeState> {
    await this.wait();
    // The same parser as the real client, so the mock cannot drift.
    return parsePledgeState(PLEDGE_STATE_FIXTURES[this.scenario]);
  }

  async castVote(
    _cycleId: string,
    causeId: string,
    _idempotencyKey: string,
  ): Promise<PledgeVoteResponse> {
    await this.wait();
    if (this.failWith) {
      const { status, body } = PLEDGE_VOTE_FIXTURES.errors[this.failWith];
      throw decodePledgeError({ ...body, statusCode: status });
    }
    return parseVoteResponse({
      vote: { cause_id: causeId, created_at: new Date().toISOString() },
      created: true,
    });
  }
}
