/**
 * Which CauseIcon to draw for a cause.
 *
 * Mapped by `cause_id`, never by `candidates[].icon`: the backend sends the
 * Figma variant name there ("mental", "animal welfare", "cancer ribbon"…),
 * while the cause ids are exactly the CauseIcon keys.
 */

import type { CauseIconType } from '@components/CauseIcon';

const CAUSE_ICONS: readonly CauseIconType[] = [
  'women-cancer',
  'animal-welfare',
  'mental-health',
  'environment',
  'women-children',
  'education',
  'human-rights',
];

/** The icon for `causeId`, or null for a cause the app has no icon for. */
export function pledgeCauseIcon(causeId: string): CauseIconType | null {
  return (CAUSE_ICONS as readonly string[]).includes(causeId)
    ? (causeId as CauseIconType)
    : null;
}
