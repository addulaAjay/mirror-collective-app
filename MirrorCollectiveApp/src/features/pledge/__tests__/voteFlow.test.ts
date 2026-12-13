/**
 * POST /api/pledge/cycles/{id}/votes outcomes (contract pledge-1.0):
 *  201 / 200 replay / 409 already_voted → success (already_voted shows the
 *  stored vote); 409 voting_closed|voting_not_open, 403 not_eligible,
 *  404 cycle_not_found, 422 invalid_cause → a specific "rejected" message;
 *  403 feature_disabled → disabled; network/unknown → retryable failure.
 * The Idempotency-Key belongs to the attempt and is reused on retry.
 */
import { MockPledgeClient, PledgeApiError, type PledgeClient } from '../client';
import { VOTE_COPY } from '../copy';
import { newVoteAttempt, submitPledgeVote } from '../voteFlow';

const attempt = newVoteAttempt('2027-Q1', 'animal-welfare');

function clientThat(
  impl: PledgeClient['castVote'],
): PledgeClient & { castVote: jest.Mock } {
  return {
    getState: jest.fn(),
    castVote: jest.fn(impl),
  } as unknown as PledgeClient & { castVote: jest.Mock };
}

describe('newVoteAttempt', () => {
  it('creates a unique key per attempt', () => {
    const a = newVoteAttempt('2027-Q1', 'animal-welfare');
    const b = newVoteAttempt('2027-Q1', 'animal-welfare');
    expect(a.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
    expect(a.idempotencyKey).not.toBe(b.idempotencyKey);
    expect(a).toMatchObject({ cycleId: '2027-Q1', causeId: 'animal-welfare' });
  });
});

describe('submitPledgeVote', () => {
  it('sends the attempt key and returns success on 201', async () => {
    const c = new MockPledgeClient({ latencyMs: 0 });
    const spy = jest.spyOn(c, 'castVote');
    const out = await submitPledgeVote(c, attempt);
    expect(spy).toHaveBeenCalledWith(
      '2027-Q1',
      'animal-welfare',
      attempt.idempotencyKey,
    );
    expect(out).toEqual({
      kind: 'success',
      created: true,
      storedCauseId: 'animal-welfare',
      differs: false,
    });
  });

  it('200 replay of the same cause → success, created false', async () => {
    const c = new MockPledgeClient({ latencyMs: 0 });
    await submitPledgeVote(c, attempt);
    const out = await submitPledgeVote(c, attempt);
    expect(out).toMatchObject({
      kind: 'success',
      created: false,
      differs: false,
    });
  });

  it('409 already_voted → success showing the stored (different) vote', async () => {
    const c = new MockPledgeClient({
      latencyMs: 0,
      voteBehavior: 'already_voted',
    });
    const out = await submitPledgeVote(c, attempt);
    expect(out).toEqual({
      kind: 'success',
      created: false,
      storedCauseId: 'mental-health',
      differs: true,
    });
  });

  it('a later vote for another cause → the earlier vote stands', async () => {
    const c = new MockPledgeClient({ latencyMs: 0 });
    await submitPledgeVote(c, newVoteAttempt('2027-Q1', 'mental-health'));
    const out = await submitPledgeVote(c, attempt);
    expect(out).toMatchObject({
      kind: 'success',
      storedCauseId: 'mental-health',
      differs: true,
    });
  });

  it('409 already_voted naming the chosen cause → not flagged as different', async () => {
    const c = clientThat(() =>
      Promise.reject(
        new PledgeApiError('already_voted', 'x', 409, {
          cause_id: 'animal-welfare',
          created_at: '2027-01-10T12:00:00Z',
        }),
      ),
    );
    expect(await submitPledgeVote(c, attempt)).toMatchObject({
      kind: 'success',
      differs: false,
    });
  });

  it('409 already_voted without a stored vote → success, unknown cause', async () => {
    const c = clientThat(() =>
      Promise.reject(new PledgeApiError('already_voted', 'x', 409, null)),
    );
    const out = await submitPledgeVote(c, attempt);
    expect(out).toEqual({
      kind: 'success',
      created: false,
      storedCauseId: null,
      differs: false,
    });
  });

  it.each([
    'voting_closed',
    'voting_not_open',
    'not_eligible',
    'cycle_not_found',
    'invalid_cause',
  ] as const)('%s → rejected with its own message', async code => {
    const c = new MockPledgeClient({ latencyMs: 0, voteBehavior: code });
    const out = await submitPledgeVote(c, attempt);
    expect(out).toEqual({
      kind: 'rejected',
      code,
      message: VOTE_COPY.rejected[code],
    });
    expect(VOTE_COPY.rejected[code]).not.toBe(VOTE_COPY.interrupted);
  });

  it('403 feature_disabled → disabled', async () => {
    const c = new MockPledgeClient({
      latencyMs: 0,
      voteBehavior: 'feature_disabled',
    });
    expect(await submitPledgeVote(c, attempt)).toEqual({ kind: 'disabled' });
  });

  it.each(['network_error', 'unknown', 'contract_violation'] as const)(
    '%s → retryable failure',
    async code => {
      const c = clientThat(() =>
        Promise.reject(new PledgeApiError(code, 'boom')),
      );
      expect(await submitPledgeVote(c, attempt)).toEqual({
        kind: 'failed',
        code,
      });
    },
  );

  it('a non-PledgeApiError throw → retryable unknown failure', async () => {
    const c = clientThat(() => Promise.reject(new Error('weird')));
    expect(await submitPledgeVote(c, attempt)).toEqual({
      kind: 'failed',
      code: 'unknown',
    });
  });

  it('retry after a network failure reuses the key and succeeds', async () => {
    const c = new MockPledgeClient({
      latencyMs: 0,
      voteBehavior: 'network_once',
    });
    const spy = jest.spyOn(c, 'castVote');
    expect((await submitPledgeVote(c, attempt)).kind).toBe('failed');
    expect((await submitPledgeVote(c, attempt)).kind).toBe('success');
    expect(spy.mock.calls.map(call => call[2])).toEqual([
      attempt.idempotencyKey,
      attempt.idempotencyKey,
    ]);
  });
});

describe('MockPledgeClient vote simulation', () => {
  it('a recorded vote shows up in the next GET /state', async () => {
    const c = new MockPledgeClient({ latencyMs: 0 });
    expect((await c.getState()).my_vote).toBeNull();
    await c.castVote('2027-Q1', 'women-cancer', 'k1');
    expect((await c.getState()).my_vote?.cause_id).toBe('women-cancer');
  });

  it('already_voted stores the fixture vote so /state agrees', async () => {
    const c = new MockPledgeClient({
      latencyMs: 0,
      voteBehavior: 'already_voted',
    });
    await c.castVote('2027-Q1', 'women-cancer', 'k1').catch(() => undefined);
    expect((await c.getState()).my_vote?.cause_id).toBe('mental-health');
  });

  it('rejects a vote outside voting_open like the server', async () => {
    const c = new MockPledgeClient({ latencyMs: 0, scenario: 'voting_closed' });
    await expect(
      c.castVote('2027-Q1', 'women-cancer', 'k'),
    ).rejects.toMatchObject({ code: 'voting_closed' });
  });

  it('rejects an unknown cause with invalid_cause', async () => {
    const c = new MockPledgeClient({ latencyMs: 0 });
    await expect(c.castVote('2027-Q1', 'nope', 'k')).rejects.toMatchObject({
      code: 'invalid_cause',
    });
  });

  it('network_error always fails with network_error', async () => {
    const c = new MockPledgeClient({
      latencyMs: 0,
      voteBehavior: 'network_error',
    });
    await expect(
      c.castVote('2027-Q1', 'women-cancer', 'k'),
    ).rejects.toMatchObject({ code: 'network_error' });
  });
});
