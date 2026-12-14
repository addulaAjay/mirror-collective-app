/**
 * Maps GET /api/pledge/state to what the Ledger ("THE MIRROR PLEDGE") shows.
 *
 * Figma draws four Ledger frames (Dev-Master V2):
 *   8162:700  voting open, not voted        → large ring, VIEW CAUSES
 *   8182:3562 vote counted                   → small ring, voted cause, BACK
 *   8162:711  no donation / before a cycle   → large ring, GO HOME
 *   8162:722  after winning                  → small ring, winner rows, GO HOME
 * Phases Figma does not draw reuse the closest frame and set `needsDesign`.
 *
 * The ring always shows ledger.total_donated_cents (completed donations
 * only). A per-cycle amount is shown only for a completed donation.
 */

import { LEDGER_COPY } from './copy';
import { formatPledgeAmount, formatUsdCompact } from './formatAmount';
import type { PledgeCandidate, PledgeState } from './types';

export type PledgeLedgerFrame =
  | '8162:700'
  | '8182:3562'
  | '8162:711'
  | '8162:722';

export type PledgeLedgerAction = 'causes' | 'back' | 'home';

export interface PledgeLedgerVoteCard {
  causeId: string;
  name: string;
  partnerName: string;
}

export interface PledgeLedgerWinner {
  title: string;
  partnerName: string | null;
  status: string;
}

export interface PledgeLedgerView {
  frame: PledgeLedgerFrame;
  ring: 'large' | 'small';
  /** Formatted total, or null when the server value is unusable. */
  amount: string | null;
  /** "across causes supported…" inside the large ring. */
  showCaption: boolean;
  /** Body line(s) under the ring (700 / 711, closed phases). */
  message: string | null;
  /** Italic line above the vote card (3562). */
  statusLine: string | null;
  voteCard: PledgeLedgerVoteCard | null;
  winner: PledgeLedgerWinner | null;
  cta: { label: string; action: PledgeLedgerAction };
  needsDesign: boolean;
}

function candidate(
  state: PledgeState,
  causeId: string | null | undefined,
): PledgeCandidate | null {
  if (!causeId) return null;
  return state.cycle?.candidates.find(c => c.cause_id === causeId) ?? null;
}

function base(state: PledgeState): Pick<PledgeLedgerView, 'amount'> {
  return { amount: formatUsdCompact(state.ledger.total_donated_cents) };
}

const CTA = {
  causes: { label: LEDGER_COPY.ctaViewCauses, action: 'causes' },
  back: { label: LEDGER_COPY.ctaBack, action: 'back' },
  home: { label: LEDGER_COPY.ctaGoHome, action: 'home' },
} as const;

function largeRing(
  state: PledgeState,
  frame: PledgeLedgerFrame,
  message: string,
  cta: PledgeLedgerView['cta'],
  needsDesign: boolean,
): PledgeLedgerView {
  return {
    ...base(state),
    frame,
    ring: 'large',
    showCaption: true,
    message,
    statusLine: null,
    voteCard: null,
    winner: null,
    cta,
    needsDesign,
  };
}

function votedView(
  state: PledgeState,
  message: string | null,
  needsDesign: boolean,
): PledgeLedgerView {
  const c = candidate(state, state.my_vote?.cause_id);
  return {
    ...base(state),
    frame: '8182:3562',
    ring: 'small',
    showCaption: false,
    message,
    statusLine: LEDGER_COPY.voteCounted,
    voteCard: c
      ? { causeId: c.cause_id, name: c.name, partnerName: c.partner_name }
      : null,
    winner: null,
    cta: CTA.back,
    needsDesign,
  };
}

function beforeCycle(state: PledgeState): PledgeLedgerView {
  const label = state.cycle?.label;
  if (state.phase === 'no_cycle' || !label) {
    return largeRing(state, '8162:711', LEDGER_COPY.noCycle, CTA.home, true);
  }
  const first = state.ledger.latest === null;
  return largeRing(
    state,
    '8162:711',
    first
      ? LEDGER_COPY.firstCycleBegins(label)
      : LEDGER_COPY.nextCycleBegins(label),
    CTA.home,
    !first,
  );
}

function donationStatus(state: PledgeState): string {
  const latest = state.ledger.latest;
  if (!latest || latest.cycle_id !== state.cycle?.cycle_id) {
    return LEDGER_COPY.statusPending;
  }
  if (latest.status !== 'completed') return LEDGER_COPY.statusPending;
  const amount = formatPledgeAmount(latest);
  return amount
    ? LEDGER_COPY.statusCompletedWithAmount(amount)
    : LEDGER_COPY.statusCompleted;
}

function resultsView(state: PledgeState): PledgeLedgerView {
  const winnerId = state.cycle?.winner_cause_id ?? null;
  const c = candidate(state, winnerId);
  const latest = state.ledger.latest;
  const fromLedger =
    latest && winnerId && latest.cause_id === winnerId ? latest : null;
  const name = c?.name ?? fromLedger?.cause_name ?? null;
  return {
    ...base(state),
    frame: '8162:722',
    ring: 'small',
    showCaption: false,
    message: null,
    statusLine: null,
    voteCard: null,
    winner: {
      title: name ? LEDGER_COPY.winner(name) : LEDGER_COPY.resultsGeneric,
      partnerName: c?.partner_name ?? fromLedger?.partner_name ?? null,
      status: donationStatus(state),
    },
    cta: CTA.home,
    needsDesign: name === null,
  };
}

export function buildPledgeLedgerView(state: PledgeState): PledgeLedgerView {
  switch (state.phase) {
    case 'no_cycle':
    case 'upcoming':
      return beforeCycle(state);
    case 'voting_open':
      return state.my_vote
        ? votedView(state, null, false)
        : largeRing(
            state,
            '8162:700',
            LEDGER_COPY.impactBody,
            CTA.causes,
            false,
          );
    case 'voting_closed':
      return state.my_vote
        ? votedView(state, LEDGER_COPY.votingClosed, true)
        : largeRing(
            state,
            '8162:700',
            LEDGER_COPY.votingClosed,
            CTA.back,
            true,
          );
    case 'results':
      return resultsView(state);
  }
}
