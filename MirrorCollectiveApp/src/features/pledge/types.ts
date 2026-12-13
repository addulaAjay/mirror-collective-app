/**
 * Mirror Pledge API contract pledge-1.0 (shared with the backend, B2).
 *
 * Kept in one module so it is easy to sync with the backend's contract
 * document. Field names are the wire names.
 */

export const PLEDGE_CONTRACT_VERSION = 'pledge-1.0';

export const PLEDGE_PHASES = [
  'no_cycle',
  'upcoming',
  'voting_open',
  'voting_closed',
  'results',
] as const;
export type PledgePhase = (typeof PLEDGE_PHASES)[number];

export const DONATION_STATUSES = ['pending', 'completed'] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export interface PledgeCandidate {
  cause_id: string;
  name: string;
  description: string | null;
  /** The Figma icon variant name ("mental", "cancer ribbon"…). Draw icons
   *  from `cause_id` instead (pledgeCauseIcon). */
  icon: string;
  partner_name: string;
}

export interface PledgeCycle {
  cycle_id: string;
  /** e.g. "Q1 2027" */
  label: string;
  vote_opens_at: string;
  vote_closes_at: string;
  results_published_at: string | null;
  candidates: PledgeCandidate[];
  /** Only set when phase === 'results'. */
  winner_cause_id: string | null;
}

export interface PledgeVote {
  cause_id: string;
  created_at: string;
}

export interface PledgeLedgerLatest {
  cycle_id: string;
  label: string;
  cause_id: string;
  cause_name: string;
  partner_name: string;
  /** null unless status is "completed". */
  amount_cents: number | null;
  status: DonationStatus;
}

export interface PledgeLedger {
  /** Sum of COMPLETED donations across non-test cycles. */
  total_donated_cents: number;
  latest: PledgeLedgerLatest | null;
}

/** GET /api/pledge/state → 200 */
export interface PledgeState {
  contract_version: string;
  phase: PledgePhase;
  contribution_percent: number;
  cycle: PledgeCycle | null;
  my_vote: PledgeVote | null;
  eligible_to_vote: boolean;
  ledger: PledgeLedger;
}

/** POST /api/pledge/cycles/{cycle_id}/votes → 201 (created) / 200 (replay) */
export interface PledgeVoteResponse {
  vote: PledgeVote;
  created: boolean;
}

/** Error codes from the contract, plus client-side ones. */
export const PLEDGE_ERROR_CODES = [
  'feature_disabled',
  'already_voted',
  'voting_not_open',
  'voting_closed',
  'not_eligible',
  'cycle_not_found',
  'invalid_cause',
] as const;
export type PledgeServerErrorCode = (typeof PLEDGE_ERROR_CODES)[number];
export type PledgeErrorCode =
  | PledgeServerErrorCode
  | 'network_error'
  | 'contract_violation'
  | 'unknown';
