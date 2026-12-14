/**
 * Ledger variants from GET /api/pledge/state (Figma Dev-Master V2):
 * 8162:700 voting open, 8182:3562 vote counted, 8162:711 no donation yet,
 * 8162:722 after winning. The total is always ledger.total_donated_cents.
 */
import { LEDGER_COPY } from '../copy';
import { PLEDGE_STATE_FIXTURES, type PledgeFixtureName } from '../fixtures';
import { buildPledgeLedgerView } from '../ledgerView';
import { parsePledgeState } from '../parseState';
import type { PledgeState } from '../types';

const stateOf = (name: PledgeFixtureName): PledgeState =>
  parsePledgeState(PLEDGE_STATE_FIXTURES[name]);

const viewOf = (name: PledgeFixtureName) =>
  buildPledgeLedgerView(stateOf(name));

describe('buildPledgeLedgerView', () => {
  it('voting open, not voted → 700 with VIEW CAUSES', () => {
    const v = viewOf('voting_open_not_voted');
    expect(v.frame).toBe('8162:700');
    expect(v.ring).toBe('large');
    expect(v.amount).toBe('$0');
    expect(v.showCaption).toBe(true);
    expect(v.message).toBe(LEDGER_COPY.impactBody);
    expect(v.statusLine).toBeNull();
    expect(v.voteCard).toBeNull();
    expect(v.winner).toBeNull();
    expect(v.cta).toEqual({ label: 'VIEW CAUSES', action: 'causes' });
    expect(v.needsDesign).toBe(false);
  });

  it('does not claim the ledger is "Updated live"', () => {
    expect(LEDGER_COPY.impactBody).not.toMatch(/live/i);
    expect(LEDGER_COPY.impactBody).toMatch(/Accountable always\.$/);
  });

  it('voting open, not eligible → 700 (All Causes is read-only)', () => {
    const v = viewOf('voting_open_not_eligible');
    expect(v.frame).toBe('8162:700');
    expect(v.cta.action).toBe('causes');
  });

  it('voting open, voted → 3562 with the voted cause card and BACK', () => {
    const v = viewOf('voting_open_voted');
    expect(v.frame).toBe('8182:3562');
    expect(v.ring).toBe('small');
    expect(v.showCaption).toBe(false);
    expect(v.statusLine).toBe('Your vote has been counted for this quarter');
    expect(v.voteCard).toEqual({
      causeId: 'women-cancer',
      name: 'Women’s Cancer',
      partnerName: 'SHARE Cancer Support',
    });
    expect(v.cta).toEqual({ label: 'BACK', action: 'back' });
    expect(v.needsDesign).toBe(false);
  });

  it('voted for a cause missing from the cycle → no card, still 3562', () => {
    const s = stateOf('voting_open_voted');
    const v = buildPledgeLedgerView({
      ...s,
      my_vote: { cause_id: 'education', created_at: s.my_vote!.created_at },
    });
    expect(v.frame).toBe('8182:3562');
    expect(v.voteCard).toBeNull();
  });

  it('upcoming, first cycle → 711 with the cycle label from the server', () => {
    const v = viewOf('upcoming');
    expect(v.frame).toBe('8162:711');
    expect(v.ring).toBe('large');
    expect(v.amount).toBe('$0');
    expect(v.message).toBe(
      'The first Mirror Pledge cycle begins in Q1\u00A02027.',
    );
    expect(v.cta).toEqual({ label: 'GO HOME', action: 'home' });
    expect(v.needsDesign).toBe(false);
  });

  it('upcoming after an earlier cycle → "next" cycle wording (NEEDS DESIGN)', () => {
    const done = stateOf('results_completed_donation');
    const v = buildPledgeLedgerView({
      ...stateOf('upcoming'),
      ledger: done.ledger,
    });
    expect(v.frame).toBe('8162:711');
    expect(v.amount).toBe('$1.2K');
    expect(v.message).toBe(
      'The next Mirror Pledge cycle begins in Q1\u00A02027.',
    );
    expect(v.needsDesign).toBe(true);
  });

  it('no cycle → 711 without inventing a date (NEEDS DESIGN)', () => {
    const v = viewOf('no_cycle');
    expect(v.frame).toBe('8162:711');
    expect(v.message).toBe(LEDGER_COPY.noCycle);
    expect(v.message).not.toMatch(/Q\d/);
    expect(v.cta.action).toBe('home');
    expect(v.needsDesign).toBe(true);
  });

  it('voting closed, voted → 3562 layout (NEEDS DESIGN)', () => {
    const v = viewOf('voting_closed');
    expect(v.frame).toBe('8182:3562');
    expect(v.statusLine).toBe(LEDGER_COPY.voteCounted);
    expect(v.voteCard?.causeId).toBe('women-cancer');
    expect(v.message).toBe(LEDGER_COPY.votingClosed);
    expect(v.cta.action).toBe('back');
    expect(v.needsDesign).toBe(true);
  });

  it('voting closed, not voted → closed message, no cause list', () => {
    const v = buildPledgeLedgerView({
      ...stateOf('voting_closed'),
      my_vote: null,
    });
    expect(v.frame).toBe('8162:700');
    expect(v.message).toBe(LEDGER_COPY.votingClosed);
    expect(v.voteCard).toBeNull();
    expect(v.cta.action).toBe('back');
    expect(v.needsDesign).toBe(true);
  });

  it('results, completed donation → 722 with winner, partner, amount', () => {
    const v = viewOf('results_completed_donation');
    expect(v.frame).toBe('8162:722');
    expect(v.ring).toBe('small');
    expect(v.amount).toBe('$1.2K');
    expect(v.winner).toEqual({
      title: 'Animal’s Welfare has won this Quarter’s vote for cause!',
      partnerName: 'Best Friends Animal Society',
      status: 'Donation Sent · $1.2K',
    });
    expect(v.cta).toEqual({ label: 'GO HOME', action: 'home' });
    expect(v.needsDesign).toBe(false);
  });

  it('results, pending donation → status Donation Pending and no amount', () => {
    const v = viewOf('results_pending_donation');
    expect(v.frame).toBe('8162:722');
    expect(v.amount).toBe('$0');
    expect(v.winner?.status).toBe('Donation Pending');
    expect(JSON.stringify(v.winner)).not.toMatch(/\$/);
  });

  it('results, completed without an amount → "Donation Sent" only', () => {
    const s = stateOf('results_completed_donation');
    const v = buildPledgeLedgerView({
      ...s,
      ledger: {
        ...s.ledger,
        latest: { ...s.ledger.latest!, amount_cents: null },
      },
    });
    expect(v.winner?.status).toBe('Donation Sent');
  });

  it('results, ledger.latest is another cycle → Donation Pending, partner from candidate', () => {
    const s = stateOf('results_completed_donation');
    const v = buildPledgeLedgerView({
      ...s,
      ledger: {
        ...s.ledger,
        latest: { ...s.ledger.latest!, cycle_id: '2026-Q4' },
      },
    });
    expect(v.winner?.status).toBe('Donation Pending');
    expect(v.winner?.partnerName).toBe('Best Friends Animal Society');
  });

  it('results, winner unknown → generic line, no name (NEEDS DESIGN)', () => {
    const s = stateOf('results_pending_donation');
    const v = buildPledgeLedgerView({
      ...s,
      cycle: { ...s.cycle!, winner_cause_id: null },
      ledger: { ...s.ledger, latest: null },
    });
    expect(v.frame).toBe('8162:722');
    expect(v.winner?.title).toBe(LEDGER_COPY.resultsGeneric);
    expect(v.winner?.partnerName).toBeNull();
    expect(v.needsDesign).toBe(true);
  });

  it('never shows a fabricated total', () => {
    const s = stateOf('voting_open_not_voted');
    const v = buildPledgeLedgerView({
      ...s,
      ledger: { ...s.ledger, total_donated_cents: -5 },
    });
    expect(v.amount).toBeNull();
  });
});
