/**
 * pledge-1.0 client: wire format, auth, and error-code decoding. Unknown
 * error codes decode to 'unknown'; screens branch on the code only.
 */
jest.mock('@services/tokenManager', () => ({
  __esModule: true,
  tokenManager: {
    getValidToken: jest.fn().mockResolvedValue('fake.jwt.token'),
  },
}));
jest.mock('@services/authEvents', () => ({
  __esModule: true,
  authEvents: {
    emitSessionExpired: jest.fn(),
    emitSubscriptionRequired: jest.fn(),
  },
}));

import openStateFile from '../__fixtures__/state/voting_open_not_voted.json';
import alreadyVoted from '../__fixtures__/votes/error_already_voted.json';
import cycleNotFound from '../__fixtures__/votes/error_cycle_not_found.json';
import featureDisabled from '../__fixtures__/votes/error_feature_disabled.json';
import invalidCause from '../__fixtures__/votes/error_invalid_cause.json';
import notEligible from '../__fixtures__/votes/error_not_eligible.json';
import votingClosed from '../__fixtures__/votes/error_voting_closed.json';
import votingNotOpen from '../__fixtures__/votes/error_voting_not_open.json';
import voteCreated from '../__fixtures__/votes/vote_created.json';
import voteReplayed from '../__fixtures__/votes/vote_replay_same_cause.json';
import { MockPledgeClient, PledgeApiError, RealPledgeClient } from '../client';

const openState = openStateFile.body;

type FetchMock = jest.Mock<Promise<Response>, [RequestInfo, RequestInit?]>;
const originalFetch = global.fetch;

function mockFetch(status: number, body: unknown): FetchMock {
  const fetchMock: FetchMock = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: 'mocked',
    headers: { get: () => null },
    json: jest.fn().mockResolvedValue(body),
    text: jest.fn().mockResolvedValue(JSON.stringify(body)),
  } as unknown as Response);
  (global as unknown as { fetch: FetchMock }).fetch = fetchMock;
  return fetchMock;
}

function sent(fetchMock: FetchMock, i = 0) {
  const [url, init] = fetchMock.mock.calls[i];
  return {
    url: String(url),
    method: init?.method,
    headers: (init?.headers ?? {}) as Record<string, string>,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
}

async function errorOf(p: Promise<unknown>): Promise<PledgeApiError> {
  try {
    await p;
  } catch (e) {
    return e as PledgeApiError;
  }
  throw new Error('expected a rejection');
}

afterAll(() => {
  (global as unknown as { fetch: typeof fetch }).fetch = originalFetch;
});

describe('RealPledgeClient.getState', () => {
  it('GETs /api/pledge/state with auth and parses the body', async () => {
    const f = mockFetch(200, openState);
    const state = await new RealPledgeClient().getState();
    const req = sent(f);
    expect(req.url).toMatch(/\/api\/pledge\/state$/);
    expect(req.method).toBe('GET');
    expect(req.headers.Authorization).toBe('Bearer fake.jwt.token');
    expect(state.phase).toBe('voting_open');
    expect(state.cycle?.candidates).toHaveLength(3);
  });

  it('decodes 403 feature_disabled', async () => {
    mockFetch(403, featureDisabled.body);
    const err = await errorOf(new RealPledgeClient().getState());
    expect(err).toBeInstanceOf(PledgeApiError);
    expect(err.code).toBe('feature_disabled');
    expect(err.status).toBe(403);
  });

  it('turns an invalid body into contract_violation', async () => {
    mockFetch(200, { ...openState, phase: 'mystery' });
    const err = await errorOf(new RealPledgeClient().getState());
    expect(err.code).toBe('contract_violation');
  });

  it('reports an unreachable server as network_error', async () => {
    (global as unknown as { fetch: jest.Mock }).fetch = jest
      .fn()
      .mockRejectedValue(new TypeError('Network request failed'));
    const err = await errorOf(new RealPledgeClient().getState());
    expect(err.code).toBe('network_error');
  });

  it('decodes an unknown code as unknown', async () => {
    mockFetch(400, { error: 'brand_new_code', message: 'x' });
    const err = await errorOf(new RealPledgeClient().getState());
    expect(err.code).toBe('unknown');
    expect(err.message).toBe('x');
  });

  it('accepts the nested { error: { code, message } } envelope', async () => {
    mockFetch(403, { error: { code: 'feature_disabled', message: 'off' } });
    const err = await errorOf(new RealPledgeClient().getState());
    expect(err.code).toBe('feature_disabled');
    expect(err.message).toBe('off');
  });

  it("decodes FastAPI's generic 422 (no error code) as unknown", async () => {
    mockFetch(422, {
      detail: [
        { loc: ['body'], msg: 'JSON decode error', type: 'json_invalid' },
      ],
    });
    const err = await errorOf(new RealPledgeClient().getState());
    expect(err.code).toBe('unknown');
    expect(err.status).toBe(422);
  });

  it('treats a 5xx as unknown with its status', async () => {
    mockFetch(500, { message: 'boom' });
    const err = await errorOf(new RealPledgeClient().getState());
    expect(err.code).toBe('unknown');
    expect(err.status).toBe(500);
  });
});

describe('RealPledgeClient.castVote', () => {
  it('POSTs the cause to the cycle with an Idempotency-Key', async () => {
    const f = mockFetch(201, voteCreated.body);
    const res = await new RealPledgeClient().castVote(
      '2027-Q1',
      'mental-health',
      'key-123',
    );
    const req = sent(f);
    expect(req.url).toMatch(/\/api\/pledge\/cycles\/2027-Q1\/votes$/);
    expect(req.method).toBe('POST');
    expect(req.body).toEqual({ cause_id: 'mental-health' });
    expect(req.headers['Idempotency-Key']).toBe('key-123');
    expect(res).toEqual({ vote: voteCreated.body.vote, created: true });
  });

  it('URL-encodes the cycle id', async () => {
    const f = mockFetch(201, voteCreated.body);
    await new RealPledgeClient().castVote('a/b c', 'mental-health', 'k');
    expect(sent(f).url).toMatch(/\/api\/pledge\/cycles\/a%2Fb%20c\/votes$/);
  });

  it('treats a 200 replay as success with created=false', async () => {
    mockFetch(200, voteReplayed.body);
    const res = await new RealPledgeClient().castVote(
      '2027-Q1',
      'mental-health',
      'k',
    );
    expect(res.created).toBe(false);
  });

  it('decodes already_voted with the stored vote', async () => {
    mockFetch(409, alreadyVoted.body);
    const err = await errorOf(
      new RealPledgeClient().castVote('2027-Q1', 'women-cancer', 'k'),
    );
    expect(err.code).toBe('already_voted');
    expect(err.status).toBe(409);
    expect(err.myVote).toEqual(alreadyVoted.body.my_vote);
  });

  it.each([
    [votingNotOpen, 'voting_not_open'],
    [votingClosed, 'voting_closed'],
    [notEligible, 'not_eligible'],
    [cycleNotFound, 'cycle_not_found'],
    [invalidCause, 'invalid_cause'],
    [featureDisabled, 'feature_disabled'],
  ])('decodes %#: %s', async (fixture, code) => {
    mockFetch(fixture.status, fixture.body);
    const err = await errorOf(
      new RealPledgeClient().castVote('2027-Q1', 'mental-health', 'k'),
    );
    expect(err.code).toBe(code);
    expect(err.status).toBe(fixture.status);
    expect(err.myVote).toBeNull();
  });
});

describe('MockPledgeClient', () => {
  it('serves the selected fixture', async () => {
    const c = new MockPledgeClient({
      scenario: 'results_completed_donation',
      latencyMs: 0,
    });
    expect((await c.getState()).phase).toBe('results');
  });

  it('defaults to voting open', async () => {
    const c = new MockPledgeClient({ latencyMs: 0 });
    const s = await c.getState();
    expect(s.phase).toBe('voting_open');
    expect(s.my_vote).toBeNull();
  });

  it('records a vote for a candidate', async () => {
    const c = new MockPledgeClient({ latencyMs: 0 });
    const res = await c.castVote('2027-Q1', 'animal-welfare', 'k');
    expect(res.created).toBe(true);
    expect(res.vote.cause_id).toBe('animal-welfare');
  });

  it('fails with the configured code', async () => {
    const c = new MockPledgeClient({ latencyMs: 0, failWith: 'voting_closed' });
    const err = await errorOf(c.castVote('2027-Q1', 'animal-welfare', 'k'));
    expect(err.code).toBe('voting_closed');
  });
});
