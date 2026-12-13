/**
 * Pledge Home: which Figma frame each server phase maps to, and the copy it
 * shows. Figma draws four frames (3159, 755, 1074, 1395); the other phases
 * reuse the closest frame and are listed in the PR as needing design.
 */
import { HOME_COPY } from '../copy';
import { PLEDGE_STATE_FIXTURES, type PledgeFixtureName } from '../fixtures';
import { buildPledgeHomeView } from '../homeView';
import { parsePledgeState } from '../parseState';

const view = (name: PledgeFixtureName) =>
  buildPledgeHomeView(parsePledgeState(PLEDGE_STATE_FIXTURES[name]));

describe('buildPledgeHomeView', () => {
  it('upcoming -> 8162:3159 (before voting opens)', () => {
    const v = view('upcoming');
    expect(v.frame).toBe('8162:3159');
    expect(v.showIntro).toBe(true);
    expect(v.card).toBeNull();
    expect(v.cta.label).toBe('MAKE AN IMPACT');
    expect(v.footer).toEqual([HOME_COPY.footerBeforeOpen]);
    expect(v.needsDesign).toBe(false);
  });

  it('voting open, not voted -> 8162:755', () => {
    const v = view('voting_open_not_voted');
    expect(v.frame).toBe('8162:755');
    expect(v.showIntro).toBe(true);
    expect(v.cta.label).toBe('MAKE AN IMPACT');
    expect(v.footer).toEqual(['Voting has opened this quarter.']);
    expect(v.needsDesign).toBe(false);
  });

  it('voting open, voted -> 8162:1074 with the cause name', () => {
    const v = view('voting_open_voted');
    expect(v.frame).toBe('8162:1074');
    expect(v.showIntro).toBe(false);
    expect(v.card).toEqual({
      lead: 'Your vote has been counted.',
      title: 'Thank you for voting for Women’s Cancer',
      note: 'Results will be shared after the voting window closes.',
    });
    expect(v.cta.label).toBe('SEE IMPACT');
    expect(v.footer).toEqual([]);
  });

  it('results -> 8162:1395 with the winner', () => {
    for (const name of [
      'results_pending_donation',
      'results_completed_donation',
    ] as const) {
      const v = view(name);
      expect(v.frame).toBe('8162:1395');
      expect(v.statusLine).toBe('Voting has been closed for this cycle.');
      expect(v.card).toEqual({
        lead: null,
        title: 'Animal’s Welfare has won this Quarter’s vote for cause!',
        note: null,
      });
      expect(v.cta.label).toBe('IMPACT IN MOTION');
    }
  });

  it('every CTA goes to the Ledger route A2 implements', () => {
    for (const name of Object.keys(PLEDGE_STATE_FIXTURES)) {
      expect(view(name as PledgeFixtureName).cta.route).toBe(
        'MirrorPledgeLedger',
      );
    }
  });

  describe('phases Figma does not draw (need design)', () => {
    it('no_cycle reuses 8162:3159', () => {
      const v = view('no_cycle');
      expect(v.frame).toBe('8162:3159');
      expect(v.showIntro).toBe(true);
      expect(v.footer).toEqual([HOME_COPY.footerBeforeOpen]);
      expect(v.needsDesign).toBe(true);
    });

    it('voting open but not eligible reuses 8162:755 and says why', () => {
      const v = view('voting_open_not_eligible');
      expect(v.frame).toBe('8162:755');
      expect(v.footer).toEqual([
        'Voting has opened this quarter.',
        HOME_COPY.footerNotEligible,
      ]);
      expect(v.needsDesign).toBe(true);
    });

    it('voting closed, not yet published, reuses 8162:1395 without a winner', () => {
      const v = view('voting_closed');
      expect(v.frame).toBe('8162:1395');
      expect(v.statusLine).toBe('Voting has been closed for this cycle.');
      // The fixture voter keeps their thank-you; the results line waits.
      expect(v.card).toEqual({
        lead: 'Your vote has been counted.',
        title: 'Thank you for voting for Women’s Cancer',
        note: null,
      });
      expect(v.cta.label).toBe('SEE IMPACT');
      expect(v.needsDesign).toBe(true);
    });
  });

  it('falls back to a generic thank-you when the voted cause is unknown', () => {
    const s = parsePledgeState(PLEDGE_STATE_FIXTURES.voting_open_voted);
    const v = buildPledgeHomeView({
      ...s,
      my_vote: { cause_id: 'gone', created_at: '2027-01-05T00:00:00Z' },
    });
    expect(v.card?.title).toBe('Thank you for voting.');
  });

  it('hides the winner card when the winner cannot be named', () => {
    const s = parsePledgeState(
      PLEDGE_STATE_FIXTURES.results_completed_donation,
    );
    const v = buildPledgeHomeView({
      ...s,
      cycle: s.cycle && { ...s.cycle, winner_cause_id: 'gone' },
      ledger: { ...s.ledger, latest: null },
    });
    expect(v.card).toBeNull();
  });

  it('names the winner from the ledger when the candidate list lacks it', () => {
    const s = parsePledgeState(
      PLEDGE_STATE_FIXTURES.results_completed_donation,
    );
    const v = buildPledgeHomeView({
      ...s,
      cycle: s.cycle && { ...s.cycle, candidates: [] },
    });
    expect(v.card?.title).toBe(
      'Animal’s Welfare has won this Quarter’s vote for cause!',
    );
  });
});
