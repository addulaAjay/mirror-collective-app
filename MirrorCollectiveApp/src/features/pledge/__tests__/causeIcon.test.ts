import { pledgeCauseIcon } from '../causeIcon';
import { PLEDGE_STATE_FIXTURES } from '../fixtures';
import { parsePledgeState } from '../parseState';

describe('pledgeCauseIcon', () => {
  it('maps by cause_id, not by the Figma icon name', () => {
    const s = parsePledgeState(PLEDGE_STATE_FIXTURES.voting_open_not_voted);
    for (const c of s.cycle?.candidates ?? []) {
      expect(pledgeCauseIcon(c.cause_id)).toBe(c.cause_id);
      expect(pledgeCauseIcon(c.icon)).toBeNull();
    }
  });

  it('returns null for an unknown cause', () => {
    expect(pledgeCauseIcon('space-exploration')).toBeNull();
  });
});
