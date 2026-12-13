import upcomingFile from '../__fixtures__/state/upcoming.json';
import {
  PledgeContractError,
  parsePledgeState,
  parseVoteResponse,
} from '../parseState';

const upcoming = upcomingFile.body;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe('parsePledgeState', () => {
  it('accepts a valid body and ignores extra fields', () => {
    const body = { ...clone(upcoming), statusCode: 200, extra: 'x' };
    const s = parsePledgeState(body);
    expect(s.phase).toBe('upcoming');
    expect(s.cycle?.label).toBe('Q1 2027');
    expect((s as unknown as Record<string, unknown>).extra).toBeUndefined();
  });

  it.each<[string, (b: any) => void]>([
    ['an unknown phase', b => (b.phase = 'coming_soon')],
    ['a missing ledger', b => delete b.ledger],
    ['a non-integer total', b => (b.ledger.total_donated_cents = 1.5)],
    ['a non-boolean eligibility', b => (b.eligible_to_vote = 'yes')],
    ['a candidate without a name', b => delete b.cycle.candidates[0].name],
    ['a bad my_vote', b => (b.my_vote = { cause_id: 3 })],
    ['a missing cycle on upcoming', b => (b.cycle = null)],
    [
      'an unknown donation status',
      b =>
        (b.ledger.latest = {
          cycle_id: '2026-Q4',
          label: 'Q4 2026',
          cause_id: 'education',
          cause_name: 'Education',
          partner_name: 'Partner',
          amount_cents: null,
          status: 'paid',
        }),
    ],
  ])('rejects %s', (_label, mutate) => {
    const body = clone(upcoming) as any;
    mutate(body);
    expect(() => parsePledgeState(body)).toThrow(PledgeContractError);
  });

  it('rejects a non-object', () => {
    expect(() => parsePledgeState(null)).toThrow(PledgeContractError);
    expect(() => parsePledgeState([])).toThrow(PledgeContractError);
  });

  it('accepts a null candidate description', () => {
    const body = clone(upcoming) as any;
    body.cycle.candidates[0].description = null;
    expect(parsePledgeState(body).cycle?.candidates[0].description).toBeNull();
  });
});

describe('parseVoteResponse', () => {
  it('rejects a body without a vote', () => {
    expect(() => parseVoteResponse({ created: true })).toThrow(
      PledgeContractError,
    );
  });
});
