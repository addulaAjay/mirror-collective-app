/**
 * Pledge Home copy. Verbatim from Figma (Dev-Master V2 8162:688) except:
 *  - money is only ever stated as "2% of your subscription" (user decision);
 *  - Figma's placeholder cause names and sample amounts are replaced by
 *    server data — placeholderGuard.test.ts fails if any ships;
 *  - the "Click here to be notified…" notify opt-in is deferred to v1.1, so
 *    those sentences are not shown (no dead link ships);
 *  - lines marked NEEDS DESIGN cover phases Figma does not draw.
 */

export const HOME_COPY = {
  title: 'THE MIRROR PLEDGE',
  /** 8162:3473 / 8162:1069 */
  body: '2% of your subscription supports causes that matter. Each quarter, the community votes. You see exactly where the impact goes.',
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
