/**
 * Pledge Home copy. Verbatim from Figma (Dev-Master V2 8162:688) except:
 *  - money is only ever stated as "2% of net subscription revenue" (product
 *    decision 2026-12-13);
 *  - Figma's placeholder cause names and sample amounts are replaced by
 *    server data — placeholderGuard.test.ts fails if any ships;
 *  - the "Click here to be notified…" notify opt-in is deferred to v1.1, so
 *    those sentences are not shown (no dead link ships);
 *  - lines marked NEEDS DESIGN cover phases Figma does not draw.
 */

export const HOME_COPY = {
  title: 'THE MIRROR PLEDGE',
  /** 8162:3473 / 8162:1069 */
  body: '2% of net subscription revenue supports causes that matter. Each quarter, the community votes. You see exactly where the impact goes.',
  /** 8162:3474 */
  tagline: 'Small acts. Shared intentions. Real-world impact.',
  /** 8162:3476, without the deferred notify sentence. */
  footerBeforeOpen: 'Voting opens once per quarter.',
  /** 8162:1072 */
  footerVotingOpen: 'Voting has opened this quarter.',
  /** NEEDS DESIGN: voting open, user not eligible to vote. */
  footerNotEligible: 'Voting is open to members with an active subscription.',
  /** 8162:1388 */
  voteCounted: 'Your vote has been counted.',
  /** 8162:1389, with the server's cause name in place of the placeholder. */
  thankYouFor: (causeName: string) => `Thank you for voting for ${causeName}`,
  /** Fallback when the voted cause is not in the cycle (NEEDS DESIGN). */
  thankYouGeneric: 'Thank you for voting.',
  /** 8162:1390 */
  resultsLater: 'Results will be shared after the voting window closes.',
  /** 8162:1708 */
  votingClosed: 'Voting has been closed for this cycle.',
  /** 8162:1710, with the server's winning cause name. */
  winner: (causeName: string) =>
    `${causeName} has won this Quarter’s vote for cause!`,
  ctaMakeImpact: 'MAKE AN IMPACT',
  ctaSeeImpact: 'SEE IMPACT',
  ctaImpactInMotion: 'IMPACT IN MOTION',
  /** NEEDS DESIGN: GET /state failed. */
  loadError: 'We couldn’t load the Mirror Pledge right now.',
  retry: 'TRY AGAIN',
} as const;

const NBSP = '\u00A0';
const keepTogether = (text: string): string => text.replace(/ /g, NBSP);

/**
 * Ledger copy (Figma 8162:700 / 8182:3562 / 8162:711 / 8162:722). The total
 * and every name come from the server.
 */
export const LEDGER_COPY = {
  title: 'THE MIRROR PLEDGE',
  /** 8162:708 */
  ringCaption: 'across causes supported by the Mirror community',
  /**
   * 8162:705 minus Figma's real-time claim: the total is entered by an
   * operator from finance reports, so it is not real-time and the sentence
   * is dropped (placeholderGuard pins this).
   */
  impactBody:
    'This is what collective reflection can do.\nSmall acts. Shared intention. Real-world impact. Accountable always.',
  /**
   * 8162:716, with the server's cycle label in place of Figma's "Q4". The
   * label's spaces are non-breaking so "Q1 2027" never splits over lines.
   */
  firstCycleBegins: (label: string) =>
    `The first Mirror Pledge cycle begins in ${keepTogether(label)}.`,
  /** NEEDS DESIGN: next cycle scheduled after an earlier one. */
  nextCycleBegins: (label: string) =>
    `The next Mirror Pledge cycle begins in ${keepTogether(label)}.`,
  /** NEEDS DESIGN: no cycle scheduled yet, so no date is known. */
  noCycle: 'The first Mirror Pledge cycle is coming soon.',
  /** 8182:3567 */
  voteCounted: 'Your vote has been counted for this quarter',
  /** NEEDS DESIGN (voting closed); Home 8162:1708 wording. */
  votingClosed: HOME_COPY.votingClosed,
  /** 8162:727, with the server's winning cause name. */
  winner: HOME_COPY.winner,
  /** NEEDS DESIGN: results published but the winner is unknown. */
  resultsGeneric: 'This quarter’s vote has closed.',
  /** 8162:739 / 8162:750 / 8162:751 */
  partnerLabel: 'NON-PROFIT PARTNER',
  statusLabel: 'DONATION STATUS',
  statusCompleted: 'Donation Sent',
  /** NEEDS DESIGN: Figma shows only the status word, no amount. */
  statusCompletedWithAmount: (amount: string) => `Donation Sent · ${amount}`,
  statusPending: 'Donation Pending',
  ctaViewCauses: 'VIEW CAUSES',
  ctaBack: 'BACK',
  ctaGoHome: 'GO HOME',
  /** NEEDS DESIGN: GET /state failed. */
  loadError: HOME_COPY.loadError,
  retry: HOME_COPY.retry,
} as const;

/** All Causes copy (Figma 8162:689, cause card 8162:2403). */
export const CAUSES_COPY = {
  /** 8162:692 */
  titleOpen: 'THIS QUARTER’S VOTE IS OPEN',
  /** 8162:693 */
  subtitleOpen:
    'Choose the cause you want the Mirror Giving Pool to support this Quarter.',
  /** NEEDS DESIGN: the list outside an open vote. */
  titleReadOnly: 'THIS QUARTER’S CAUSES',
  /** NEEDS DESIGN: no cycle. */
  noCauses: 'There are no causes to show right now.',
  /** 8162:2414 */
  partnerLabel: 'FEATURED NON PROFIT PARTNER',
  /** 8162:2416 */
  vote: 'VOTE FOR THIS CAUSE',
  /** NEEDS DESIGN: marks the user's vote in the read-only list. */
  yourVote: 'YOUR VOTE',
  /** 8162:698 */
  footer:
    'All featured partners are reviewed before being added to a quarterly vote.',
} as const;

/** Vote confirm overlay (8162:2417), confirmation (2034), error (2048). */
export const VOTE_COPY = {
  /** 8162:2421 */
  confirmQuestion:
    'Confirm your vote for this cause for this quarter’s Mirror Pledge support?',
  confirm: 'CONFIRM',
  back: 'BACK',
  /** 8162:2425 */
  oncePerCycle: 'You can vote once per quarterly cycle.',
  /** 8162:2039–2043 */
  thankYou: 'THANK YOU!',
  counted: 'Your vote has been counted.',
  thanksBody:
    'Thank you for helping shape where the Mirror Pledge support is dedicated this quarter.',
  resultsLater: 'Results will be shared once voting closes at end of quarter.',
  /** NEEDS DESIGN: 409 already_voted for a different cause. */
  alreadyVotedFor: (causeName: string) =>
    `Your earlier vote for ${causeName} is the one that counts this quarter.`,
  /** 8162:2053–2056 */
  sorry: 'SORRY!',
  didntGoThrough: 'Your vote didn’t go through.',
  interrupted: 'Something interrupted the connection. Please try again.',
  tryAgain: 'TRY AGAIN',
  goHome: 'GO HOME',
  /** NEEDS DESIGN: the server refused the vote (not a connection problem). */
  rejected: {
    voting_closed:
      'Voting has closed for this cycle, so this vote could not be counted.',
    voting_not_open: 'Voting hasn’t opened yet for this cycle.',
    not_eligible: HOME_COPY.footerNotEligible,
    cycle_not_found: 'This quarter’s vote is no longer available.',
    invalid_cause: 'This cause is no longer part of this quarter’s vote.',
  },
} as const;
