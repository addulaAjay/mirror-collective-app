/**
 * The one Mirror Pledge client per app run.
 *
 * In development builds with PLEDGE_USE_MOCK the client serves the fixtures
 * in ./__fixtures__ (scenario from PLEDGE_MOCK_SCENARIO, or
 * setPledgeMockScenario) so every phase can be checked in the simulator.
 */

import { PLEDGE_MOCK_SCENARIO, PLEDGE_USE_MOCK } from '@constants/config';

import {
  MockPledgeClient,
  RealPledgeClient,
  type PledgeClient,
} from './client';
import { isPledgeFixtureName, type PledgeFixtureName } from './fixtures';

let client: PledgeClient | null = null;

export function getPledgeClient(): PledgeClient {
  if (!client) {
    client = PLEDGE_USE_MOCK
      ? new MockPledgeClient({
          scenario: isPledgeFixtureName(PLEDGE_MOCK_SCENARIO)
            ? PLEDGE_MOCK_SCENARIO
            : undefined,
        })
      : new RealPledgeClient();
  }
  return client;
}

/** __DEV__ only: serve a fixture scenario from now on (simulator QA). */
export function setPledgeMockScenario(scenario: PledgeFixtureName): void {
  if (!__DEV__) return;
  client = new MockPledgeClient({ scenario });
}

/** Test-only: inject a client. */
export function __setPledgeClientForTests(next: PledgeClient | null): void {
  client = next;
}
