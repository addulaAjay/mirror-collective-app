/**
 * Mirror Moment recommendation (handoff V1.1 §9, §11, §13, §14): typed
 * outcomes for every unavailable reason, and one idempotency key per attempt.
 */

import { RRApiErrorV11, type RRClientV11 } from '../v11/client';
import { WRITE_RETRY_ATTEMPTS } from '../v11/practiceErrors';
import {
  RecommendAttemptKeys,
  formatNextEligible,
  requestPractice,
} from '../v11/recommendPractice';
import type {
  RecommendPracticeRequestV11,
  RecommendPracticeResponseV11,
} from '../v11/types';

const REQ: RecommendPracticeRequestV11 = {
  snapshot_id: 'snap_1',
  loop_family: 'pressure',
  trend_state: 'rising',
  source_screen: 'mirror_moment',
};

const REC: RecommendPracticeResponseV11 = {
  recommendation_id: 'rec_1',
  snapshot_id: 'snap_1',
  loop_family: 'pressure',
  trend_state: 'rising',
  config_version: 'rr-1.1',
  practice: {
    id: 'breath_4_6',
    title: 'Try a 2-min reset',
    type: 'breath',
    duration_sec: 90,
    steps: ['Inhale for 4.', 'Exhale for 6.', 'Repeat three more times.'],
  },
};

function clientRejecting(err: unknown): RRClientV11 {
  return {
    recommendPractice: jest.fn().mockRejectedValue(err),
  } as unknown as RRClientV11;
}

describe('requestPractice', () => {
  it('returns the practice and passes the request and key through', async () => {
    const recommendPractice = jest.fn().mockResolvedValue(REC);
    const client = { recommendPractice } as unknown as RRClientV11;

    await expect(requestPractice(client, REQ, 'key_1')).resolves.toEqual({
      kind: 'practice',
      recommendation: REC,
    });
    expect(recommendPractice).toHaveBeenCalledWith(REQ, 'key_1');
  });

  it('maps cooldown_active with its next eligible time', async () => {
    const err = new RRApiErrorV11(
      'cooldown_active',
      'cooldown',
      '2026-12-07T09:30:00Z',
    );
    await expect(
      requestPractice(clientRejecting(err), REQ, 'k'),
    ).resolves.toEqual({
      kind: 'cooldown',
      nextEligibleAt: '2026-12-07T09:30:00Z',
    });
  });

  it('maps no_eligible_practice and stale_snapshot', async () => {
    await expect(
      requestPractice(
        clientRejecting(new RRApiErrorV11('no_eligible_practice', 'none')),
        REQ,
        'k',
      ),
    ).resolves.toEqual({ kind: 'no_practice' });
    await expect(
      requestPractice(
        clientRejecting(new RRApiErrorV11('stale_snapshot', 'stale')),
        REQ,
        'k',
      ),
    ).resolves.toEqual({ kind: 'stale' });
  });

  it('maps anything else to a retryable error', async () => {
    await expect(
      requestPractice(clientRejecting(new Error('boom')), REQ, 'k'),
    ).resolves.toEqual({ kind: 'error' });
  });

  it('maps a contract_violation (malformed practice) to a retryable error', async () => {
    await expect(
      requestPractice(
        clientRejecting(new RRApiErrorV11('contract_violation', 'bad')),
        REQ,
        'k',
      ),
    ).resolves.toEqual({ kind: 'error' });
  });

  it('rejects a recommendation for a different family as an error', async () => {
    const client = {
      recommendPractice: jest
        .fn()
        .mockResolvedValue({ ...REC, loop_family: 'grief' }),
    } as unknown as RRClientV11;
    await expect(requestPractice(client, REQ, 'k')).resolves.toEqual({
      kind: 'error',
    });
  });
});

describe('requestPractice — B7 error codes', () => {
  const inProgress = (next: string | null = null) =>
    new RRApiErrorV11('write_in_progress', 'in progress', next);

  it('retries write_in_progress with the SAME key after the Retry-After wait', async () => {
    const recommendPractice = jest
      .fn()
      .mockRejectedValueOnce(inProgress('2026-12-06T10:00:01Z'))
      .mockResolvedValueOnce(REC);
    const client = { recommendPractice } as unknown as RRClientV11;
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(
      requestPractice(client, REQ, 'key_1', {
        sleep,
        now: () => Date.parse('2026-12-06T10:00:00Z'),
      }),
    ).resolves.toEqual({ kind: 'practice', recommendation: REC });
    expect(recommendPractice.mock.calls.map(c => c[1])).toEqual([
      'key_1',
      'key_1',
    ]);
    expect(sleep).toHaveBeenCalledWith(1000);
  });

  it('bounds write_in_progress retries, then reports a retryable error', async () => {
    const recommendPractice = jest.fn().mockRejectedValue(inProgress());
    const client = { recommendPractice } as unknown as RRClientV11;
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(
      requestPractice(client, REQ, 'key_1', { sleep }),
    ).resolves.toEqual({ kind: 'error' });
    expect(recommendPractice).toHaveBeenCalledTimes(WRITE_RETRY_ATTEMPTS);
    expect(new Set(recommendPractice.mock.calls.map(c => c[1]))).toEqual(
      new Set(['key_1']),
    );
  });

  it('caps a far-off Retry-After moment', async () => {
    const recommendPractice = jest
      .fn()
      .mockRejectedValueOnce(inProgress('2026-12-06T11:00:00Z'))
      .mockResolvedValueOnce(REC);
    const sleep = jest.fn().mockResolvedValue(undefined);
    await requestPractice(
      { recommendPractice } as unknown as RRClientV11,
      REQ,
      'k',
      { sleep, now: () => Date.parse('2026-12-06T10:00:00Z') },
    );
    expect(sleep.mock.calls[0][0]).toBeLessThanOrEqual(5000);
  });

  it.each([
    'family_not_in_snapshot',
    'trend_mismatch',
    'recommendation_mismatch',
  ] as const)(
    'treats %s like a stale snapshot (refresh, choose again)',
    async code => {
      await expect(
        requestPractice(
          clientRejecting(new RRApiErrorV11(code, code)),
          REQ,
          'k',
        ),
      ).resolves.toEqual({ kind: 'stale' });
    },
  );

  it.each([
    'idempotency_conflict',
    'idempotency_key_required',
    'invalid_idempotency_key',
    'idempotency_key_mismatch',
  ] as const)(
    'treats %s as a programming error (generic line, new key next time)',
    async code => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      await expect(
        requestPractice(
          clientRejecting(new RRApiErrorV11(code, code)),
          REQ,
          'k',
        ),
      ).resolves.toEqual({ kind: 'invalid_request' });
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(code));
      warn.mockRestore();
    },
  );
});

describe('RecommendAttemptKeys', () => {
  it('reuses the key while snapshot and family are unchanged (retry)', () => {
    let n = 0;
    const keys = new RecommendAttemptKeys(() => `k${++n}`);
    expect(keys.keyFor('snap_1', 'pressure')).toBe('k1');
    expect(keys.keyFor('snap_1', 'pressure')).toBe('k1');
  });

  it('starts a new attempt when the family or snapshot changes', () => {
    let n = 0;
    const keys = new RecommendAttemptKeys(() => `k${++n}`);
    keys.keyFor('snap_1', 'pressure');
    expect(keys.keyFor('snap_1', 'grief')).toBe('k2');
    expect(keys.keyFor('snap_2', 'grief')).toBe('k3');
    expect(keys.keyFor('snap_1', 'pressure')).toBe('k4');
  });

  it('starts a new attempt after reset (practice finished or closed)', () => {
    let n = 0;
    const keys = new RecommendAttemptKeys(() => `k${++n}`);
    keys.keyFor('snap_1', 'pressure');
    keys.reset();
    expect(keys.keyFor('snap_1', 'pressure')).toBe('k2');
  });
});

describe('formatNextEligible', () => {
  const at = (y: number, mo: number, d: number, h: number, mi: number) =>
    new Date(y, mo, d, h, mi);

  it('says today with a local time', () => {
    const now = at(2026, 11, 6, 8, 0);
    const next = at(2026, 11, 6, 21, 5).toISOString();
    expect(formatNextEligible(next, now)).toBe('today at 9:05 PM');
  });

  it('says tomorrow with a local time', () => {
    const now = at(2026, 11, 6, 22, 0);
    const next = at(2026, 11, 7, 0, 30).toISOString();
    expect(formatNextEligible(next, now)).toBe('tomorrow at 12:30 AM');
  });

  it('uses the weekday further out', () => {
    const now = at(2026, 11, 6, 22, 0); // Sunday
    const next = at(2026, 11, 8, 10, 0).toISOString(); // Tuesday
    expect(formatNextEligible(next, now)).toBe('Tuesday at 10:00 AM');
  });

  it('returns null for a missing or invalid time', () => {
    expect(formatNextEligible(null, new Date())).toBeNull();
    expect(formatNextEligible('not a date', new Date())).toBeNull();
  });
});
