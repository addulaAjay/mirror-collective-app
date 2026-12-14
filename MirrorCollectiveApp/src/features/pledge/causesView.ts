/**
 * Maps GET /api/pledge/state to All Causes (Figma 8162:689).
 *
 * Voting is offered only when the phase is voting_open, the user is
 * eligible and has not voted. Every other case is a read-only list (not
 * drawn in Figma → `needsDesign`).
 */

import { CAUSES_COPY, HOME_COPY, LEDGER_COPY } from './copy';
import type { PledgeState } from './types';

export interface PledgeCauseCardView {
  causeId: string;
  name: string;
  description: string | null;
  partnerName: string;
  isMyVote: boolean;
}

export interface PledgeCausesView {
  title: string;
  subtitle: string;
  cycleId: string | null;
  cards: PledgeCauseCardView[];
  canVote: boolean;
  needsDesign: boolean;
}

function cards(state: PledgeState): PledgeCauseCardView[] {
  const mine = state.my_vote?.cause_id ?? null;
  return (state.cycle?.candidates ?? []).map(c => ({
    causeId: c.cause_id,
    name: c.name,
    description: c.description,
    partnerName: c.partner_name,
    isMyVote: c.cause_id === mine,
  }));
}

function readOnlySubtitle(state: PledgeState): string {
  switch (state.phase) {
    case 'upcoming':
      return HOME_COPY.footerBeforeOpen;
    case 'voting_open':
      return state.my_vote
        ? LEDGER_COPY.voteCounted
        : HOME_COPY.footerNotEligible;
    default:
      return HOME_COPY.votingClosed;
  }
}

export function buildPledgeCausesView(state: PledgeState): PledgeCausesView {
  const cycle = state.cycle;
  if (!cycle) {
    return {
      title: CAUSES_COPY.titleReadOnly,
      subtitle: CAUSES_COPY.noCauses,
      cycleId: null,
      cards: [],
      canVote: false,
      needsDesign: true,
    };
  }
  const open = state.phase === 'voting_open';
  const canVote = open && state.eligible_to_vote && state.my_vote === null;
  return {
    title: open ? CAUSES_COPY.titleOpen : CAUSES_COPY.titleReadOnly,
    subtitle: canVote ? CAUSES_COPY.subtitleOpen : readOnlySubtitle(state),
    cycleId: cycle.cycle_id,
    cards: cards(state),
    canVote,
    needsDesign: !canVote,
  };
}
