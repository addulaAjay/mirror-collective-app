/**
 * Validates pledge-1.0 response bodies. Invalid data is a contract fault and
 * is never shown. Unknown extra fields are dropped.
 */

import {
  DONATION_STATUSES,
  PLEDGE_PHASES,
  type DonationStatus,
  type PledgeCandidate,
  type PledgeCycle,
  type PledgeLedger,
  type PledgeLedgerLatest,
  type PledgePhase,
  type PledgeState,
  type PledgeVote,
  type PledgeVoteResponse,
} from './types';

export class PledgeContractError extends Error {
  constructor(path: string) {
    super(`pledge-1.0 contract violation at ${path}`);
    this.name = 'PledgeContractError';
  }
}

type Obj = Record<string, unknown>;

function obj(v: unknown, path: string): Obj {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) {
    throw new PledgeContractError(path);
  }
  return v as Obj;
}

function str(v: unknown, path: string): string {
  if (typeof v !== 'string') throw new PledgeContractError(path);
  return v;
}

function strOrNull(v: unknown, path: string): string | null {
  return v === null || v === undefined ? null : str(v, path);
}

function int(v: unknown, path: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v)) {
    throw new PledgeContractError(path);
  }
  return v;
}

function bool(v: unknown, path: string): boolean {
  if (typeof v !== 'boolean') throw new PledgeContractError(path);
  return v;
}

function oneOf<T extends string>(
  v: unknown,
  allowed: readonly T[],
  path: string,
): T {
  if (typeof v !== 'string' || !(allowed as readonly string[]).includes(v)) {
    throw new PledgeContractError(path);
  }
  return v as T;
}

function parseVote(v: unknown, path: string): PledgeVote {
  const o = obj(v, path);
  return {
    cause_id: str(o.cause_id, `${path}.cause_id`),
    created_at: str(o.created_at, `${path}.created_at`),
  };
}

function parseCandidate(v: unknown, path: string): PledgeCandidate {
  const o = obj(v, path);
  return {
    cause_id: str(o.cause_id, `${path}.cause_id`),
    name: str(o.name, `${path}.name`),
    description: strOrNull(o.description, `${path}.description`),
    icon: str(o.icon, `${path}.icon`),
    partner_name: str(o.partner_name, `${path}.partner_name`),
  };
}

function parseCycle(v: unknown, path: string): PledgeCycle {
  const o = obj(v, path);
  if (!Array.isArray(o.candidates)) {
    throw new PledgeContractError(`${path}.candidates`);
  }
  return {
    cycle_id: str(o.cycle_id, `${path}.cycle_id`),
    label: str(o.label, `${path}.label`),
    vote_opens_at: str(o.vote_opens_at, `${path}.vote_opens_at`),
    vote_closes_at: str(o.vote_closes_at, `${path}.vote_closes_at`),
    results_published_at: strOrNull(
      o.results_published_at,
      `${path}.results_published_at`,
    ),
    candidates: o.candidates.map((c, i) =>
      parseCandidate(c, `${path}.candidates[${i}]`),
    ),
    winner_cause_id: strOrNull(o.winner_cause_id, `${path}.winner_cause_id`),
  };
}

function parseLatest(v: unknown, path: string): PledgeLedgerLatest | null {
  if (v === null || v === undefined) return null;
  const o = obj(v, path);
  return {
    cycle_id: str(o.cycle_id, `${path}.cycle_id`),
    label: str(o.label, `${path}.label`),
    cause_id: str(o.cause_id, `${path}.cause_id`),
    cause_name: str(o.cause_name, `${path}.cause_name`),
    partner_name: str(o.partner_name, `${path}.partner_name`),
    amount_cents:
      o.amount_cents === null || o.amount_cents === undefined
        ? null
        : int(o.amount_cents, `${path}.amount_cents`),
    status: oneOf<DonationStatus>(
      o.status,
      DONATION_STATUSES,
      `${path}.status`,
    ),
  };
}

function parseLedger(v: unknown, path: string): PledgeLedger {
  const o = obj(v, path);
  return {
    total_donated_cents: int(
      o.total_donated_cents,
      `${path}.total_donated_cents`,
    ),
    latest: parseLatest(o.latest, `${path}.latest`),
  };
}

export function parsePledgeState(body: unknown): PledgeState {
  const o = obj(body, 'state');
  const phase = oneOf<PledgePhase>(o.phase, PLEDGE_PHASES, 'state.phase');
  const cycle =
    o.cycle === null || o.cycle === undefined
      ? null
      : parseCycle(o.cycle, 'state.cycle');
  // Every phase but no_cycle is about a cycle.
  if (phase !== 'no_cycle' && cycle === null) {
    throw new PledgeContractError('state.cycle');
  }
  return {
    contract_version: str(o.contract_version, 'state.contract_version'),
    phase,
    contribution_percent: int(
      o.contribution_percent,
      'state.contribution_percent',
    ),
    cycle,
    my_vote:
      o.my_vote === null || o.my_vote === undefined
        ? null
        : parseVote(o.my_vote, 'state.my_vote'),
    eligible_to_vote: bool(o.eligible_to_vote, 'state.eligible_to_vote'),
    ledger: parseLedger(o.ledger, 'state.ledger'),
  };
}

export function parseVoteResponse(body: unknown): PledgeVoteResponse {
  const o = obj(body, 'vote_response');
  return {
    vote: parseVote(o.vote, 'vote_response.vote'),
    created: bool(o.created, 'vote_response.created'),
  };
}

/** Lenient read of an error body's `my_vote` (already_voted). */
export function tryParseVote(v: unknown): PledgeVote | null {
  try {
    return v === null || v === undefined ? null : parseVote(v, 'my_vote');
  } catch {
    return null;
  }
}
