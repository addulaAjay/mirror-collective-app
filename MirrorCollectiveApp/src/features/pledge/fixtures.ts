/**
 * Mirror Pledge contract fixtures, as `{ status, body }`.
 *
 * SYNCED COPY of the backend's contracts/pledge-1.0/fixtures/{state,votes}/
 * (mirror_collective_python_api, B2 #202, commit 811337b). Do not edit by
 * hand: when the backend changes them, copy the directories over again,
 *   cp <api>/contracts/pledge-1.0/fixtures/state/*.json  ./__fixtures__/state/
 *   cp <api>/contracts/pledge-1.0/fixtures/votes/*.json  ./__fixtures__/votes/
 * and run the tests: fixtures.test.ts pins that every state parses against
 * the app's contract parser and that every contract variant is present.
 *
 * Used by MockPledgeClient (__DEV__ simulator QA) and the render tests.
 */

import stateNoCycle from './__fixtures__/state/no_cycle.json';
import stateResultsCompletedDonation from './__fixtures__/state/results_completed_donation.json';
import stateResultsPendingDonation from './__fixtures__/state/results_pending_donation.json';
import stateUpcoming from './__fixtures__/state/upcoming.json';
import stateVotingClosed from './__fixtures__/state/voting_closed.json';
import stateVotingOpenNotEligible from './__fixtures__/state/voting_open_not_eligible.json';
import stateVotingOpenNotVoted from './__fixtures__/state/voting_open_not_voted.json';
import stateVotingOpenVoted from './__fixtures__/state/voting_open_voted.json';
import errorAlreadyVoted from './__fixtures__/votes/error_already_voted.json';
import errorCycleNotFound from './__fixtures__/votes/error_cycle_not_found.json';
import errorFeatureDisabled from './__fixtures__/votes/error_feature_disabled.json';
import errorInvalidCause from './__fixtures__/votes/error_invalid_cause.json';
import errorNotEligible from './__fixtures__/votes/error_not_eligible.json';
import errorVotingClosed from './__fixtures__/votes/error_voting_closed.json';
import errorVotingNotOpen from './__fixtures__/votes/error_voting_not_open.json';
import voteCreated from './__fixtures__/votes/vote_created.json';
import voteReplaySameCause from './__fixtures__/votes/vote_replay_same_cause.json';

/** GET /api/pledge/state, one per contract variant (`{ status, body }`). */
export const PLEDGE_STATE_FIXTURE_FILES = {
  no_cycle: stateNoCycle,
  upcoming: stateUpcoming,
  voting_open_not_voted: stateVotingOpenNotVoted,
  voting_open_voted: stateVotingOpenVoted,
  voting_open_not_eligible: stateVotingOpenNotEligible,
  voting_closed: stateVotingClosed,
  results_pending_donation: stateResultsPendingDonation,
  results_completed_donation: stateResultsCompletedDonation,
} as const;

export type PledgeFixtureName = keyof typeof PLEDGE_STATE_FIXTURE_FILES;

/** The state response bodies, by fixture name. */
export const PLEDGE_STATE_FIXTURES: Record<PledgeFixtureName, unknown> =
  Object.fromEntries(
    Object.entries(PLEDGE_STATE_FIXTURE_FILES).map(([k, f]) => [k, f.body]),
  ) as Record<PledgeFixtureName, unknown>;

/** POST /api/pledge/cycles/{id}/votes responses (`{ status, body }`). */
export const PLEDGE_VOTE_FIXTURES = {
  vote_created: voteCreated,
  vote_replay_same_cause: voteReplaySameCause,
  errors: {
    already_voted: errorAlreadyVoted,
    voting_not_open: errorVotingNotOpen,
    voting_closed: errorVotingClosed,
    not_eligible: errorNotEligible,
    feature_disabled: errorFeatureDisabled,
    cycle_not_found: errorCycleNotFound,
    invalid_cause: errorInvalidCause,
  },
} as const;

export function isPledgeFixtureName(v: unknown): v is PledgeFixtureName {
  return typeof v === 'string' && v in PLEDGE_STATE_FIXTURE_FILES;
}
