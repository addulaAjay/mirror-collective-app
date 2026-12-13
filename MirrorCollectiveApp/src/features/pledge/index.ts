/** Mirror Pledge entry point for screens (contract pledge-1.0). */

export {
  getPledgeClient,
  setPledgeMockScenario,
  __setPledgeClientForTests,
} from './clientRegistry';
export * from './types';
export { MockPledgeClient, PledgeApiError, RealPledgeClient } from './client';
export type { PledgeClient } from './client';
export { HOME_COPY } from './copy';
export { pledgeEntryRoute } from './entry';
export type { PledgeEntryRoute } from './entry';
export { pledgeCauseIcon } from './causeIcon';
export { formatPledgeAmount, formatUsdCompact } from './formatAmount';
export { buildPledgeHomeView } from './homeView';
export type { PledgeHomeView } from './homeView';
export { PLEDGE_STATE_FIXTURES } from './fixtures';
export type { PledgeFixtureName } from './fixtures';
export { usePledgeState } from './usePledgeState';
