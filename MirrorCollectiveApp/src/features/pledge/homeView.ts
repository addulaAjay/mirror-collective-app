/**
 * Maps GET /api/pledge/state to what Pledge Home shows.
 *
 * Figma draws four Home frames (Dev-Master V2): 8162:3159 before voting
 * opens, 8162:755 voting open, 8162:1074 vote cast, 8162:1395 results. The
 * phases Figma does not draw reuse the closest frame and set `needsDesign`.
 */

import { HOME_COPY } from './copy';
import type { PledgeState } from './types';

export type PledgeHomeFrame =
  | '8162:3159'
  | '8162:755'
  | '8162:1074'
  | '8162:1395';

export interface PledgeHomeCard {
  lead: string | null;
  title: string;
  note: string | null;
}

export interface PledgeHomeView {
  frame: PledgeHomeFrame;
  /** Body + italic tagline (3159 / 755). */
  showIntro: boolean;
  /** Italic line above the card (1395). */
  statusLine: string | null;
  card: PledgeHomeCard | null;
  /** All CTAs lead to the Ledger, which A2 implements. */
  cta: { label: string; route: 'MirrorPledgeLedger' };
  /** Muted italic lines under the CTA. */
  footer: string[];
  needsDesign: boolean;
}

const LEDGER = 'MirrorPledgeLedger' as const;

function causeName(state: PledgeState, causeId: string | null): string | null {
  if (!causeId) return null;
  const candidate = state.cycle?.candidates.find(c => c.cause_id === causeId);
  if (candidate) return candidate.name;
  const latest = state.ledger.latest;
  return latest && latest.cause_id === causeId ? latest.cause_name : null;
}

function thankYouCard(state: PledgeState, withNote: boolean): PledgeHomeCard {
  const name = causeName(state, state.my_vote?.cause_id ?? null);
  return {
    lead: HOME_COPY.voteCounted,
    title: name ? HOME_COPY.thankYouFor(name) : HOME_COPY.thankYouGeneric,
    note: withNote ? HOME_COPY.resultsLater : null,
  };
}

function intro(
  frame: PledgeHomeFrame,
  footer: string[],
  needsDesign: boolean,
): PledgeHomeView {
  return {
    frame,
    showIntro: true,
    statusLine: null,
    card: null,
    cta: { label: HOME_COPY.ctaMakeImpact, route: LEDGER },
    footer,
    needsDesign,
  };
}

export function buildPledgeHomeView(state: PledgeState): PledgeHomeView {
  switch (state.phase) {
    case 'no_cycle':
      return intro('8162:3159', [HOME_COPY.footerBeforeOpen], true);
    case 'upcoming':
      return intro('8162:3159', [HOME_COPY.footerBeforeOpen], false);
    case 'voting_open':
      if (state.my_vote) {
        return {
          frame: '8162:1074',
          showIntro: false,
          statusLine: null,
          card: thankYouCard(state, true),
          cta: { label: HOME_COPY.ctaSeeImpact, route: LEDGER },
          footer: [],
          needsDesign: false,
        };
      }
      return state.eligible_to_vote
        ? intro('8162:755', [HOME_COPY.footerVotingOpen], false)
        : intro(
            '8162:755',
            [HOME_COPY.footerVotingOpen, HOME_COPY.footerNotEligible],
            true,
          );
    case 'voting_closed':
      return {
        frame: '8162:1395',
        showIntro: false,
        statusLine: HOME_COPY.votingClosed,
        card: state.my_vote ? thankYouCard(state, false) : null,
        cta: { label: HOME_COPY.ctaSeeImpact, route: LEDGER },
        footer: [],
        needsDesign: true,
      };
    case 'results': {
      const winner = causeName(state, state.cycle?.winner_cause_id ?? null);
      return {
        frame: '8162:1395',
        showIntro: false,
        statusLine: HOME_COPY.votingClosed,
        card: winner
          ? { lead: null, title: HOME_COPY.winner(winner), note: null }
          : null,
        cta: { label: HOME_COPY.ctaImpactInMotion, route: LEDGER },
        footer: [],
        needsDesign: false,
      };
    }
  }
}
