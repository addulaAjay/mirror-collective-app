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
  type MockVoteBehavior,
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

/**
 * __DEV__ only: serve a fixture scenario from now on (simulator QA), and
 * optionally answer votes with `voteBehavior` (an error, 'network_once'…).
 */
export function setPledgeMockScenario(
  scenario: PledgeFixtureName,
  voteBehavior?: MockVoteBehavior,
): void {
  if (!__DEV__) return;
  client = new MockPledgeClient({ scenario, voteBehavior });
}

/** Test-only: inject a client. */
export function __setPledgeClientForTests(next: PledgeClient | null): void {
  client = next;
}
