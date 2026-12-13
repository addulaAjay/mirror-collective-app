/**
 * All Causes (Figma 8162:689): the cycle's candidates, with a vote button
 * only when the phase is voting_open, the user is eligible and has not voted.
 */
import { buildPledgeCausesView } from '../causesView';
import { CAUSES_COPY, HOME_COPY, LEDGER_COPY } from '../copy';
import { PLEDGE_STATE_FIXTURES, type PledgeFixtureName } from '../fixtures';
import { parsePledgeState } from '../parseState';
import type { PledgeState } from '../types';

const stateOf = (name: PledgeFixtureName): PledgeState =>
  parsePledgeState(PLEDGE_STATE_FIXTURES[name]);
const viewOf = (name: PledgeFixtureName) =>
  buildPledgeCausesView(stateOf(name));

describe('buildPledgeCausesView', () => {
  it('voting open, eligible, not voted → Figma 689 with vote buttons', () => {
    const v = viewOf('voting_open_not_voted');
    expect(v.title).toBe('THIS QUARTER’S VOTE IS OPEN');
    expect(v.subtitle).toBe(
      'Choose the cause you want the Mirror Giving Pool to support this Quarter.',
    );
    expect(v.canVote).toBe(true);
    expect(v.cycleId).toBe('2027-Q1');
    expect(v.cards.map(c => c.causeId)).toEqual([
      'mental-health',
      'animal-welfare',
      'women-cancer',
    ]);
    expect(v.cards[1]).toEqual({
      causeId: 'animal-welfare',
      name: 'Animal’s Welfare',
      description:
        'Advocating for kindness, protection, and ethical treatment of animals across all environments.',
      partnerName: 'Best Friends Animal Society',
      isMyVote: false,
    });
    expect(v.needsDesign).toBe(false);
  });

  it('keeps a null description as null', () => {
    const s = stateOf('voting_open_not_voted');
    const candidates = s.cycle!.candidates.map((c, i) =>
      i === 0 ? { ...c, description: null } : c,
    );
    const v = buildPledgeCausesView({
      ...s,
      cycle: { ...s.cycle!, candidates },
    });
    expect(v.cards[0].description).toBeNull();
  });

  it('voting open, voted → read-only, my vote marked', () => {
    const v = viewOf('voting_open_voted');
    expect(v.canVote).toBe(false);
    expect(v.subtitle).toBe(LEDGER_COPY.voteCounted);
    expect(v.cards.filter(c => c.isMyVote).map(c => c.causeId)).toEqual([
      'women-cancer',
    ]);
    expect(v.needsDesign).toBe(true);
  });

  it('voting open, not eligible → read-only with the eligibility line', () => {
    const v = viewOf('voting_open_not_eligible');
    expect(v.canVote).toBe(false);
    expect(v.subtitle).toBe(HOME_COPY.footerNotEligible);
    expect(v.cards).toHaveLength(3);
    expect(v.needsDesign).toBe(true);
  });

  it.each<[PledgeFixtureName, string]>([
    ['upcoming', HOME_COPY.footerBeforeOpen],
    ['voting_closed', HOME_COPY.votingClosed],
    ['results_completed_donation', HOME_COPY.votingClosed],
  ])('%s → read-only causes list', (name, subtitle) => {
    const v = viewOf(name);
    expect(v.canVote).toBe(false);
    expect(v.title).toBe(CAUSES_COPY.titleReadOnly);
    expect(v.subtitle).toBe(subtitle);
    expect(v.needsDesign).toBe(true);
  });

  it('no cycle → no cards and an empty-state line', () => {
    const v = viewOf('no_cycle');
    expect(v.canVote).toBe(false);
    expect(v.cycleId).toBeNull();
    expect(v.cards).toEqual([]);
    expect(v.subtitle).toBe(CAUSES_COPY.noCauses);
  });
});
