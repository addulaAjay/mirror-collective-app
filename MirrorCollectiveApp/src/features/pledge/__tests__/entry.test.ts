import { pledgeEntryRoute } from '../entry';

describe('pledgeEntryRoute', () => {
  it('opens Pledge Home when the server flag is on', () => {
    expect(pledgeEntryRoute({ mirror_pledge_enabled: true })).toBe(
      'MirrorPledgeHome',
    );
  });

  it.each([
    ['off', { mirror_pledge_enabled: false }],
    ['missing', {}],
    ['not a boolean', { mirror_pledge_enabled: 'true' as unknown as boolean }],
    ['no features', undefined],
    ['null features', null],
  ])('keeps Coming Soon when the flag is %s', (_l, features) => {
    expect(pledgeEntryRoute(features)).toBe('TheMirrorPledge');
  });
});
