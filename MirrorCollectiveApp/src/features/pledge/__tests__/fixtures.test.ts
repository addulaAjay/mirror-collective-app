/**
 * The __DEV__ fixtures cover every GET /api/pledge/state variant in the
 * pledge-1.0 contract and are valid against the app's parser. They are named
 * like the backend's contracts/pledge-1.0/fixtures/*.json so B2's files can
 * replace them one for one.
 */
import { PLEDGE_STATE_FIXTURES, PLEDGE_VOTE_FIXTURES } from '../fixtures';
import { parsePledgeState, parseVoteResponse } from '../parseState';
import { PLEDGE_PHASES } from '../types';

const NAMES = Object.keys(PLEDGE_STATE_FIXTURES);

describe('pledge state fixtures', () => {
  it('has one fixture per contract variant', () => {
    expect(NAMES.sort()).toEqual(
      [
        'no_cycle',
        'upcoming',
        'voting_open_not_voted',
        'voting_open_voted',
        'voting_open_not_eligible',
        'voting_closed',
        'results_pending_donation',
        'results_completed_donation',
      ].sort(),
    );
  });

  it.each(NAMES)('%s parses against the contract', name => {
    const raw =
      PLEDGE_STATE_FIXTURES[name as keyof typeof PLEDGE_STATE_FIXTURES];
    const state = parsePledgeState(raw);
    expect(state.contract_version).toBe('pledge-1.0');
    expect(PLEDGE_PHASES).toContain(state.phase);
  });

  it('covers every phase', () => {
    const phases = new Set(
      NAMES.map(
        n =>
          parsePledgeState(
            PLEDGE_STATE_FIXTURES[n as keyof typeof PLEDGE_STATE_FIXTURES],
          ).phase,
      ),
    );
    expect([...phases].sort()).toEqual([...PLEDGE_PHASES].sort());
  });

  it.each(NAMES)('%s keeps the contract invariants', name => {
    const s = parsePledgeState(
      PLEDGE_STATE_FIXTURES[name as keyof typeof PLEDGE_STATE_FIXTURES],
    );
    // Only no_cycle has no cycle.
    expect(s.cycle === null).toBe(s.phase === 'no_cycle');
    // The winner is only known once results are published.
    if (s.cycle) {
      expect(s.cycle.winner_cause_id !== null).toBe(s.phase === 'results');
      expect(s.cycle.candidates).toHaveLength(3);
    }
    // A vote names one of the cycle's candidates.
    if (s.my_vote && s.cycle) {
      const ids = s.cycle.candidates.map(c => c.cause_id);
      expect(ids).toContain(s.my_vote.cause_id);
    }
  });

  it('has no amount unless the donation is completed', () => {
    for (const n of NAMES) {
      const latest = parsePledgeState(
        PLEDGE_STATE_FIXTURES[n as keyof typeof PLEDGE_STATE_FIXTURES],
      ).ledger.latest;
      if (latest && latest.status !== 'completed') {
        expect(latest.amount_cents).toBeNull();
      }
    }
  });

  it('distinguishes the results donation states', () => {
    expect(
      parsePledgeState(PLEDGE_STATE_FIXTURES.results_pending_donation).ledger
        .latest?.status,
    ).toBe('pending');
    expect(
      parsePledgeState(PLEDGE_STATE_FIXTURES.results_completed_donation).ledger
        .latest?.status,
    ).toBe('completed');
  });
});

describe('pledge vote fixtures', () => {
  it('parses the created and replayed responses', () => {
    expect(parseVoteResponse(PLEDGE_VOTE_FIXTURES.vote_created.body)).toEqual({
      vote: PLEDGE_VOTE_FIXTURES.vote_created.body.vote,
      created: true,
    });
    expect(
      parseVoteResponse(PLEDGE_VOTE_FIXTURES.vote_replay_same_cause.body)
        .created,
    ).toBe(false);
  });
});
