/**
 * rr-1.1 practice contract drift test (handoff V1.1 §11–§14).
 *
 * The practice fixtures in v11/__fixtures__/practice are byte copies of the
 * backend's contracts/rr-1.1/fixtures/practice (B7), synced by
 * scripts/sync-rr-fixtures.mjs. Each one is `{ status, body }` exactly as the
 * route returns it. This test pins:
 *  - the app ships every backend practice fixture and no app-only one;
 *  - the real client reads each 200 body unchanged and each error body as
 *    its typed code (never 'unknown');
 *  - MockRRClientV11 serves the same payloads, so the mock cannot drift;
 *  - when a backend checkout with the practice fixtures is reachable
 *    (MC_BACKEND_REPO or the sibling repo), the copies match it byte for byte.
 */

jest.mock('@services/tokenManager', () => ({
  __esModule: true,
  tokenManager: {
    getValidToken: jest.fn().mockResolvedValue('fake.jwt.token'),
  },
}));
jest.mock('@services/authEvents', () => ({
  __esModule: true,
  authEvents: { emitSessionExpired: jest.fn() },
}));

import { existsSync, readFileSync, readdirSync } from 'fs';
import { join, resolve } from 'path';

import {
  MockRRClientV11,
  PRACTICE_FIXTURES,
  RRApiErrorV11,
  RealRRClientV11,
} from '../v11/client';
import {
  parseCompleteResponse,
  parseRecommendResponse,
} from '../v11/parsePractice';
import type { RecommendPracticeRequestV11 } from '../v11/types';

const APP_DIR = resolve(__dirname, '../v11/__fixtures__/practice');
const BACKEND_DIR = join(
  resolve(
    process.env.MC_BACKEND_REPO ??
      resolve(__dirname, '../../../../../../mirror_collective_python_api'),
  ),
  'contracts/rr-1.1/fixtures/practice',
);

const BACKEND_PRACTICE_FIXTURES = [
  'complete_success.json',
  'error_cooldown_active.json',
  'error_no_eligible_practice.json',
  'error_stale_snapshot.json',
  'recommend_building_history.json',
  'recommend_rising.json',
];

type FetchMock = jest.Mock<Promise<Response>, [RequestInfo, RequestInit?]>;
const originalFetch = global.fetch;

function mockFetch(status: number, body: unknown): void {
  const fetchMock: FetchMock = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: 'mocked',
    headers: { get: () => null },
    json: jest.fn().mockResolvedValue(body),
    text: jest.fn().mockResolvedValue(JSON.stringify(body)),
  } as unknown as Response);
  (global as unknown as { fetch: FetchMock }).fetch = fetchMock;
}

afterAll(() => {
  (global as unknown as { fetch: typeof fetch }).fetch = originalFetch;
});

const { recommendRising, recommendBuilding, completeSuccess } =
  PRACTICE_FIXTURES;

const REQ_RISING: RecommendPracticeRequestV11 = {
  snapshot_id: recommendRising.body.snapshot_id,
  loop_family: 'overwhelm',
  trend_state: 'rising',
  source_screen: 'mirror_moment',
};

const COMPLETE_REQ = {
  completion_event_id: 'evt-1',
  recommendation_id: recommendRising.body.recommendation_id,
  snapshot_id: recommendRising.body.snapshot_id,
  practice_id: recommendRising.body.practice.id,
  source_screen: 'mirror_moment' as const,
  helpful: null,
};

describe('practice fixtures (shared with the backend)', () => {
  it('ships exactly the backend practice fixtures', () => {
    const files = readdirSync(APP_DIR)
      .filter(f => f.endsWith('.json'))
      .sort();
    expect(files).toEqual(BACKEND_PRACTICE_FIXTURES);
  });

  const backendPresent = existsSync(BACKEND_DIR);
  (backendPresent ? it : it.skip)(
    'matches the backend copies byte for byte',
    () => {
      const backend = readdirSync(BACKEND_DIR)
        .filter(f => f.endsWith('.json'))
        .sort();
      expect(backend).toEqual(BACKEND_PRACTICE_FIXTURES);
      for (const f of backend) {
        expect(readFileSync(join(APP_DIR, f), 'utf8')).toBe(
          readFileSync(join(BACKEND_DIR, f), 'utf8'),
        );
      }
    },
  );
});

describe('RealRRClientV11 against the practice fixtures', () => {
  const client = new RealRRClientV11();

  it.each([
    ['recommend_rising', recommendRising, REQ_RISING],
    [
      'recommend_building_history',
      recommendBuilding,
      {
        ...REQ_RISING,
        snapshot_id: recommendBuilding.body.snapshot_id,
        trend_state: null,
      },
    ],
  ] as const)('reads %s unchanged', async (_name, fixture, req) => {
    mockFetch(fixture.status, fixture.body);
    await expect(client.recommendPractice(req, 'k')).resolves.toEqual(
      fixture.body,
    );
  });

  it('reads complete_success unchanged', async () => {
    mockFetch(completeSuccess.status, completeSuccess.body);
    await expect(client.completePractice(COMPLETE_REQ)).resolves.toEqual(
      completeSuccess.body,
    );
  });

  it.each(Object.entries(PRACTICE_FIXTURES.errors))(
    'maps the %s error body to its typed code',
    async (code, fixture) => {
      mockFetch(fixture.status, fixture.body);
      const err = await client.recommendPractice(REQ_RISING, 'k').catch(e => e);
      expect(err).toBeInstanceOf(RRApiErrorV11);
      expect(err.code).toBe(code);
      expect(err.message).toBe(fixture.body.message);
      expect(err.nextEligibleAt).toBe(
        'next_eligible_at' in fixture.body
          ? fixture.body.next_eligible_at
          : null,
      );
    },
  );
});

describe('MockRRClientV11 serves the practice fixtures', () => {
  const mock = () => new MockRRClientV11({ latencyMs: 0 });

  it('recommend (rising) is the recommend_rising body', async () => {
    await expect(mock().recommendPractice(REQ_RISING, 'k')).resolves.toEqual(
      parseRecommendResponse(recommendRising.body),
    );
  });

  it('recommend (Building history) is the recommend_building_history body', async () => {
    const req = {
      ...REQ_RISING,
      snapshot_id: recommendBuilding.body.snapshot_id,
      trend_state: null,
    };
    await expect(mock().recommendPractice(req, 'k')).resolves.toEqual(
      parseRecommendResponse(recommendBuilding.body),
    );
  });

  it('echoes the requested snapshot, family and trend over the fixture', async () => {
    const req: RecommendPracticeRequestV11 = {
      snapshot_id: 'snap_user_selected',
      loop_family: 'grief',
      trend_state: 'steady',
      source_screen: 'mirror_moment',
    };
    const res = await mock().recommendPractice(req, 'k');
    expect(res.snapshot_id).toBe('snap_user_selected');
    expect(res.loop_family).toBe('grief');
    expect(res.trend_state).toBe('steady');
    expect(res.recommendation_id).toBe(recommendRising.body.recommendation_id);
  });

  it('complete has the complete_success shape and keeps the fixture timestamp format', async () => {
    const res = await mock().completePractice(COMPLETE_REQ);
    const fixture = parseCompleteResponse(completeSuccess.body);
    expect(Object.keys(res).sort()).toEqual(Object.keys(fixture!).sort());
    expect(res.completion_id).toMatch(/^cmp_/);
    expect(res.completed_at).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  });

  it.each(Object.entries(PRACTICE_FIXTURES.errors))(
    'failWith %s throws the fixture error',
    async (code, fixture) => {
      const err = await new MockRRClientV11({
        latencyMs: 0,
        failWith: code as RRApiErrorV11['code'],
      })
        .recommendPractice(REQ_RISING, 'k')
        .catch(e => e);
      expect(err).toMatchObject({ code, message: fixture.body.message });
    },
  );
});
