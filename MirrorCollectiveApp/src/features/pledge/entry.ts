/**
 * Where the Pledge entry points (side menu, Talk to Mirror tile) lead.
 *
 * Decided only by the server's `features.mirror_pledge_enabled` (never by
 * /state). Fails closed: anything but a literal `true` keeps the existing
 * Coming Soon screen.
 */

export type PledgeEntryRoute = 'MirrorPledgeHome' | 'TheMirrorPledge';

export function pledgeEntryRoute(
  features: { mirror_pledge_enabled?: boolean } | null | undefined,
): PledgeEntryRoute {
  return features?.mirror_pledge_enabled === true
    ? 'MirrorPledgeHome'
    : 'TheMirrorPledge';
}
