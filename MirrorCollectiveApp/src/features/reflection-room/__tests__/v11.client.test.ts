/**
 * rr-1.1 clients (handoff §13): real client wire format, idempotency keys,
 * typed errors; mock client served from the shared backend fixtures.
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

import completeFixture from '../v11/__fixtures__/practice/complete_success.json';
import cooldownFixture from '../v11/__fixtures__/practice/error_cooldown_active.json';
import noPracticeFixture from '../v11/__fixtures__/practice/error_no_eligible_practice.json';
import staleFixture from '../v11/__fixtures__/practice/error_stale_snapshot.json';
import recommendFixture from '../v11/__fixtures__/practice/recommend_rising.json';
import section6 from '../v11/__fixtures__/section6_rising_high.json';
import { MockRRClientV11, RRApiErrorV11, RealRRClientV11 } from '../v11/client';
import { LOOP_FAMILIES } from '../v11/types';

type FetchMock = jest.Mock<Promise<Response>, [RequestInfo, RequestInit?]>;
const originalFetch = global.fetch;

function mockFetch(status: number, body: unknown): FetchMock {
  const fetchMock: FetchMock = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: 'mocked',
    json: jest.fn().mockResolvedValue(body),
    text: jest.fn().mockResolvedValue(JSON.stringify(body)),
  } as unknown as Response);
  (global as unknown as { fetch: FetchMock }).fetch = fetchMock;
  return fetchMock;
}

function sent(fetchMock: FetchMock, i = 0) {
  const [url, init] = fetchMock.mock.calls[i];
  const headers = (init?.headers ?? {}) as Record<string, string>;
  return {
    url: String(url),
    method: init?.method,
    headers,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  };
}

afterAll(() => {
  (global as unknown as { fetch: typeof fetch }).fetch = originalFetch;
});

const MOTIF = {
  id: 'motif_1',
  motif_id: 'pyramid',
  motif_name: 'Pyramid',
  why_text: 'Focus in.',
  assigned_at: '2026-09-28T12:00:00Z',
  expires_at: '2026-09-29T12:00:00Z',
};

const RECOMMENDATION = {
  recommendation_id: 'rec_1',
  snapshot_id: 'snap_1',
  loop_family: 'overwhelm',
  trend_state: 'rising',
  config_version: 'rr-1.1',
  practice: {
    id: 'O1',
    title: 'One thing',
    type: 'grounding',
    duration_sec: 60,
    steps: ['a'],
  },
};

describe('RealRRClientV11', () => {
  const client = new RealRRClientV11();

  it('GET /echo/snapshot parses and validates the payload', async () => {
    const f = mockFetch(200, section6);
    const snap = await client.getSnapshot();
    expect(sent(f).method).toBe('GET');
    expect(sent(f).url).toContain('/api/echo/snapshot');
    expect(sent(f).url).not.toContain('session_id');
    expect(sent(f).headers.Authorization).toBe('Bearer fake.jwt.token');
    expect(snap.loops[0].loop_family).toBe('overwhelm');
  });

  it('turns an invalid snapshot into contract_violation, never data', async () => {
    mockFetch(200, { loops: [{ loop_id: 'grief' }] });
    await expect(client.getSnapshot()).rejects.toMatchObject({
      code: 'contract_violation',
    });
  });

  it('POST /reflection/quiz sends answers, timezone and an idempotency key', async () => {
    const f = mockFetch(200, {
      motif_session: MOTIF,
      icon: 'pyramid',
      scores: { pyramid: 3 },
    });
    const res = await client.postQuiz({
      q1: 'scattered',
      q2: 'clarity',
      q3: 'pyramid',
      q4: 'focus',
    });
    const req = sent(f);
    expect(req.body).toEqual({
      answers: { q1: 'scattered', q2: 'clarity', q3: 'pyramid', q4: 'focus' },
    });
    expect(req.headers['X-User-Timezone']).toBeTruthy();
    expect(req.headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.motif_session.expires_at).toBe(MOTIF.expires_at);
  });

  it('reads the quiz response inside the backend envelope', async () => {
    mockFetch(200, {
      success: true,
      data: {
        session_id: 'motif_1',
        motif_session: MOTIF,
        icon: 'pyramid',
        scores: {},
      },
    });
    const res = await client.postQuiz({
      q1: 'scattered',
      q2: 'clarity',
      q3: 'pyramid',
      q4: 'focus',
    });
    expect(res.motif_session).toEqual(MOTIF);
  });

  it('turns an unusable quiz response into contract_violation', async () => {
    mockFetch(200, { success: true, data: { session_id: 'x' } });
    await expect(
      client.postQuiz({
        q1: 'heavy',
        q2: 'healing',
        q3: 'spiral',
        q4: 'gentle',
      }),
    ).rejects.toMatchObject({ code: 'contract_violation' });
  });

  it('recommendPractice reuses the caller key on retry', async () => {
    const f = mockFetch(200, RECOMMENDATION);
    const req = {
      snapshot_id: 'snap_1',
      loop_family: 'overwhelm' as const,
      trend_state: 'rising' as const,
      source_screen: 'mirror_moment' as const,
    };
    await client.recommendPractice(req, 'key-1');
    await client.recommendPractice(req, 'key-1');
    expect(sent(f, 0).headers['Idempotency-Key']).toBe('key-1');
    expect(sent(f, 1).headers['Idempotency-Key']).toBe('key-1');
    expect(sent(f, 0).body).toEqual(req);
  });

  it('maps cooldown_active with next_eligible_at', async () => {
    mockFetch(409, {
      error: 'cooldown_active',
      message: 'Practice is cooling down',
      next_eligible_at: '2026-09-28T18:00:00Z',
    });
    const err = await client
      .recommendPractice(
        {
          snapshot_id: 's',
          loop_family: 'grief',
          trend_state: null,
          source_screen: 'mirror_moment',
        },
        'k',
      )
      .catch(e => e);
    expect(err).toBeInstanceOf(RRApiErrorV11);
    expect(err.code).toBe('cooldown_active');
    expect(err.nextEligibleAt).toBe('2026-09-28T18:00:00Z');
  });

  it.each(['stale_snapshot', 'no_eligible_practice', 'invalid_quiz_answer'])(
    'maps %s',
    async code => {
      mockFetch(409, { error: code, message: code });
      await expect(client.getSnapshot()).rejects.toMatchObject({ code });
    },
  );

  it('maps an unreachable network to network_error (offline)', async () => {
    (global as unknown as { fetch: jest.Mock }).fetch = jest
      .fn()
      .mockRejectedValue(new TypeError('Network request failed'));
    await expect(new RealRRClientV11().getSnapshot()).rejects.toMatchObject({
      code: 'network_error',
    });
  });

  it('an error with no status (e.g. a Keychain failure) is unknown, not offline', async () => {
    const failing = new RealRRClientV11();
    jest
      .spyOn(failing as unknown as { get: () => Promise<unknown> }, 'get')
      .mockRejectedValue(new Error('Keychain read failed'));
    await expect(failing.getSnapshot()).rejects.toMatchObject({
      code: 'unknown',
    });
  });

  it('a non-network TypeError is unknown, not offline', async () => {
    const failing = new RealRRClientV11();
    jest
      .spyOn(failing as unknown as { get: () => Promise<unknown> }, 'get')
      .mockRejectedValue(
        new TypeError("Cannot read property 'x' of undefined"),
      );
    await expect(failing.getSnapshot()).rejects.toMatchObject({
      code: 'unknown',
    });
  });

  it('a raw fetch network TypeError is offline', async () => {
    const failing = new RealRRClientV11();
    jest
      .spyOn(failing as unknown as { get: () => Promise<unknown> }, 'get')
      .mockRejectedValue(new TypeError('Network request failed'));
    await expect(failing.getSnapshot()).rejects.toMatchObject({
      code: 'network_error',
    });
  });

  it('a request timeout is not reported as offline', async () => {
    const abort = new Error('Aborted');
    abort.name = 'AbortError';
    (global as unknown as { fetch: jest.Mock }).fetch = jest
      .fn()
      .mockRejectedValue(abort);
    await expect(new RealRRClientV11().getSnapshot()).rejects.toMatchObject({
      code: 'unknown',
    });
  });

  it('maps unknown error codes to unknown', async () => {
    mockFetch(400, { error: 'SOMETHING_ELSE', message: 'x' });
    await expect(client.getSnapshot()).rejects.toMatchObject({
      code: 'unknown',
    });
  });

  it('completePractice sends the completion_event_id as the idempotency key', async () => {
    const f = mockFetch(200, {
      completion_id: 'c1',
      completed_at: '2026-09-28T12:10:00Z',
    });
    await client.completePractice({
      completion_event_id: 'evt-1',
      recommendation_id: 'rec_1',
      snapshot_id: 'snap_1',
      practice_id: 'O1',
      source_screen: 'mirror_moment',
      helpful: null,
    });
    expect(sent(f).headers['Idempotency-Key']).toBe('evt-1');
    expect(sent(f).url).toContain('/api/practice/complete');
  });

  describe('practice contract (shared backend fixtures)', () => {
    const REQ = {
      snapshot_id: recommendFixture.body.snapshot_id,
      loop_family: 'overwhelm' as const,
      trend_state: 'rising' as const,
      source_screen: 'mirror_moment' as const,
    };
    const COMPLETE_REQ = {
      completion_event_id: 'evt-1',
      recommendation_id: 'rec_1',
      snapshot_id: 'snap_1',
      practice_id: 'O1',
      source_screen: 'mirror_moment' as const,
      helpful: null,
    };

    it('reads the bare recommendation body', async () => {
      mockFetch(recommendFixture.status, recommendFixture.body);
      const res = await client.recommendPractice(REQ, 'k');
      expect(res).toEqual(recommendFixture.body);
    });

    it('still unwraps a {success, data} recommendation envelope', async () => {
      mockFetch(200, { success: true, data: recommendFixture.body });
      const res = await client.recommendPractice(REQ, 'k');
      expect(res).toEqual(recommendFixture.body);
    });

    it('rejects a recommendation with no steps as contract_violation', async () => {
      mockFetch(200, {
        ...recommendFixture.body,
        practice: { ...recommendFixture.body.practice, steps: undefined },
      });
      await expect(client.recommendPractice(REQ, 'k')).rejects.toMatchObject({
        code: 'contract_violation',
      });
    });

    it('reads the bare completion body', async () => {
      mockFetch(completeFixture.status, completeFixture.body);
      await expect(client.completePractice(COMPLETE_REQ)).resolves.toEqual(
        completeFixture.body,
      );
    });

    it('never treats a completion without completion_id as accepted', async () => {
      mockFetch(200, { completed_at: 'x' });
      await expect(client.completePractice(COMPLETE_REQ)).rejects.toMatchObject(
        { code: 'contract_violation' },
      );
    });

    it('maps the cooldown_active body with next_eligible_at', async () => {
      mockFetch(cooldownFixture.status, cooldownFixture.body);
      await expect(client.recommendPractice(REQ, 'k')).rejects.toMatchObject({
        code: 'cooldown_active',
        nextEligibleAt: cooldownFixture.body.next_eligible_at,
      });
    });

    it.each([
      ['no_eligible_practice', noPracticeFixture],
      ['stale_snapshot', staleFixture],
    ])('maps the %s body', async (code, fixture) => {
      mockFetch(fixture.status, fixture.body);
      await expect(client.recommendPractice(REQ, 'k')).rejects.toMatchObject({
        code,
        nextEligibleAt: null,
      });
    });

    // B7 codes (practice_routes.py / practice_service.py), as `_error()`
    // renders them: `{ error: <code>, message, next_eligible_at? }`.
    it.each([
      ['write_in_progress', 409],
      ['family_not_in_snapshot', 422],
      ['trend_mismatch', 422],
      ['recommendation_not_found', 404],
      ['recommendation_mismatch', 422],
      ['idempotency_conflict', 409],
      ['idempotency_key_required', 400],
      ['invalid_idempotency_key', 400],
      ['idempotency_key_mismatch', 400],
      ['completion_not_found', 404],
    ])('maps the B7 code %s (HTTP %i)', async (code, status) => {
      mockFetch(status, { error: code, message: `backend ${code}` });
      await expect(client.recommendPractice(REQ, 'k')).rejects.toMatchObject({
        code,
        message: `backend ${code}`,
      });
    });

    it('keeps write_in_progress next_eligible_at (the Retry-After moment)', async () => {
      mockFetch(409, {
        error: 'write_in_progress',
        message: 'in progress',
        next_eligible_at: '2026-09-28T12:00:03Z',
      });
      await expect(client.completePractice(COMPLETE_REQ)).rejects.toMatchObject(
        { code: 'write_in_progress', nextEligibleAt: '2026-09-28T12:00:03Z' },
      );
    });

    it('maps completion_not_found on feedback', async () => {
      mockFetch(404, {
        error: 'completion_not_found',
        message: 'Completion not found',
      });
      await expect(client.setFeedback('c1', true)).rejects.toMatchObject({
        code: 'completion_not_found',
      });
    });

    it('reads next_eligible_at from a nested error object', async () => {
      mockFetch(409, {
        error: {
          code: 'cooldown_active',
          message: 'cooling',
          next_eligible_at: '2026-12-07T09:30:00Z',
        },
      });
      await expect(client.recommendPractice(REQ, 'k')).rejects.toMatchObject({
        code: 'cooldown_active',
        nextEligibleAt: '2026-12-07T09:30:00Z',
      });
    });
  });

  it('setFeedback PATCHes the completion', async () => {
    const f = mockFetch(200, { completion_id: 'c1', helpful: true });
    await client.setFeedback('c1', true);
    expect(sent(f).method).toBe('PATCH');
    expect(sent(f).url).toContain('/api/practice/completions/c1/feedback');
    expect(sent(f).body).toEqual({ helpful: true });
  });
});

describe('MockRRClientV11', () => {
  it('serves the selected shared fixture', async () => {
    const mock = new MockRRClientV11({
      scenario: 'first_observation',
      latencyMs: 0,
    });
    const snap = await mock.getSnapshot();
    expect(snap.loops[0].trend_state).toBeNull();
  });

  it('defaults to the §6 example', async () => {
    const snap = await new MockRRClientV11({ latencyMs: 0 }).getSnapshot();
    expect(snap.loops[0].action_label).toBe('Ease Overwhelm');
  });

  it('assigns a 24h motif session on quiz', async () => {
    const res = await new MockRRClientV11({ latencyMs: 0 }).postQuiz({
      q1: 'scattered',
      q2: 'clarity',
      q3: 'pyramid',
      q4: 'focus',
    });
    const span =
      Date.parse(res.motif_session.expires_at) -
      Date.parse(res.motif_session.assigned_at);
    expect(span).toBe(24 * 60 * 60 * 1000);
  });

  it.each(LOOP_FAMILIES)(
    'serves a contract-valid practice for %s',
    async family => {
      const res = await new MockRRClientV11({
        latencyMs: 0,
      }).recommendPractice(
        {
          snapshot_id: 's',
          loop_family: family,
          trend_state: null,
          source_screen: 'mirror_moment',
        },
        'k',
      );
      expect(res.loop_family).toBe(family);
      expect(res.practice.steps.length).toBeGreaterThan(0);
    },
  );

  it('can simulate a typed failure', async () => {
    const mock = new MockRRClientV11({
      latencyMs: 0,
      failWith: 'cooldown_active',
    });
    await expect(
      mock.recommendPractice(
        {
          snapshot_id: 's',
          loop_family: 'grief',
          trend_state: null,
          source_screen: 'mirror_moment',
        },
        'k',
      ),
    ).rejects.toMatchObject({ code: 'cooldown_active' });
  });
});
