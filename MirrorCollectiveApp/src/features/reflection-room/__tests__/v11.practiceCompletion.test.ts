/**
 * Practice completion (handoff V1.1 §13, §14 "Recommendation or completion
 * fails", §16 "Safety and retries"): one completion_event_id per practice
 * run, so double taps, timeouts and retries never double-submit.
 */

import { RRApiErrorV11, type RRClientV11 } from '../v11/client';
import {
  COMPLETION_TIMEOUT_MS,
  PracticeCompletion,
  sendFeedback,
} from '../v11/practiceCompletion';
import { WRITE_RETRY_ATTEMPTS } from '../v11/practiceErrors';
import type {
  CompletePracticeRequestV11,
  CompletePracticeResponseV11,
} from '../v11/types';

const RUN = {
  recommendation_id: 'rec_1',
  snapshot_id: 'snap_1',
  practice_id: 'breath_4_6',
} as const;

const ACCEPTED: CompletePracticeResponseV11 = {
  completion_id: 'cmp_1',
  completed_at: '2026-12-06T10:00:00Z',
};

function clientWith(complete: jest.Mock): RRClientV11 {
  return { completePractice: complete } as unknown as RRClientV11;
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function sentRequests(complete: jest.Mock): CompletePracticeRequestV11[] {
  return complete.mock.calls.map(c => c[0] as CompletePracticeRequestV11);
}

afterEach(() => jest.useRealTimers());

describe('PracticeCompletion', () => {
  it('sends one request with the run context, mirror_moment and helpful', async () => {
    const complete = jest.fn().mockResolvedValue(ACCEPTED);
    const run = new PracticeCompletion(clientWith(complete), RUN, {
      newEventId: () => 'evt_1',
    });

    await expect(run.submit(true)).resolves.toEqual(ACCEPTED);

    expect(sentRequests(complete)).toEqual([
      {
        completion_event_id: 'evt_1',
        recommendation_id: 'rec_1',
        snapshot_id: 'snap_1',
        practice_id: 'breath_4_6',
        source_screen: 'mirror_moment',
        helpful: true,
      },
    ]);
    expect(run.eventId).toBe('evt_1');
  });

  it('a duplicate tap while the first request is in flight does not submit again', async () => {
    const pending = deferred<CompletePracticeResponseV11>();
    const complete = jest.fn().mockReturnValue(pending.promise);
    const run = new PracticeCompletion(clientWith(complete), RUN);

    const first = run.submit(null);
    const second = run.submit(null);
    pending.resolve(ACCEPTED);

    await expect(first).resolves.toEqual(ACCEPTED);
    await expect(second).resolves.toEqual(ACCEPTED);
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('after acceptance, further taps return the accepted outcome without a request', async () => {
    const complete = jest.fn().mockResolvedValue(ACCEPTED);
    const run = new PracticeCompletion(clientWith(complete), RUN);

    await run.submit(null);
    await expect(run.submit(false)).resolves.toEqual(ACCEPTED);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(run.accepted).toEqual(ACCEPTED);
  });

  it('a timeout rejects, and the retry reuses the same completion_event_id and body', async () => {
    jest.useFakeTimers();
    const never = deferred<CompletePracticeResponseV11>();
    const complete = jest
      .fn()
      .mockReturnValueOnce(never.promise)
      .mockResolvedValueOnce(ACCEPTED);
    const run = new PracticeCompletion(clientWith(complete), RUN, {
      newEventId: () => 'evt_retry',
    });

    const first = run.submit(true);
    jest.advanceTimersByTime(COMPLETION_TIMEOUT_MS);
    await expect(first).rejects.toMatchObject({ code: 'network_error' });

    // The user may flip Helpful before retrying; the retry must still be the
    // identical request, or the server would see a conflicting reuse.
    await expect(run.submit(false)).resolves.toEqual(ACCEPTED);

    const [a, b] = sentRequests(complete);
    expect(b).toEqual(a);
    expect(b.completion_event_id).toBe('evt_retry');
    expect(b.helpful).toBe(true);
  });

  it('a server error keeps the same event id for the retry', async () => {
    const complete = jest
      .fn()
      .mockRejectedValueOnce(new RRApiErrorV11('network_error', 'offline'))
      .mockResolvedValueOnce(ACCEPTED);
    const run = new PracticeCompletion(clientWith(complete), RUN);

    await expect(run.submit(null)).rejects.toBeInstanceOf(RRApiErrorV11);
    await expect(run.submit(null)).resolves.toEqual(ACCEPTED);

    const [a, b] = sentRequests(complete);
    expect(b.completion_event_id).toBe(a.completion_event_id);
  });

  it('a late success after a timeout is kept, so the retry does not resubmit', async () => {
    jest.useFakeTimers();
    const late = deferred<CompletePracticeResponseV11>();
    const complete = jest.fn().mockReturnValueOnce(late.promise);
    const run = new PracticeCompletion(clientWith(complete), RUN);

    const first = run.submit(null);
    jest.advanceTimersByTime(COMPLETION_TIMEOUT_MS);
    await expect(first).rejects.toBeInstanceOf(RRApiErrorV11);

    late.resolve(ACCEPTED);
    await Promise.resolve();
    await Promise.resolve();

    await expect(run.submit(null)).resolves.toEqual(ACCEPTED);
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('each practice run gets its own event id', () => {
    const complete = jest.fn();
    const a = new PracticeCompletion(clientWith(complete), RUN);
    const b = new PracticeCompletion(clientWith(complete), RUN);
    expect(a.eventId).not.toBe(b.eventId);
  });
});

describe('PracticeCompletion — write_in_progress', () => {
  const inProgress = () =>
    new RRApiErrorV11('write_in_progress', 'in progress', null);

  it('retries with the identical frozen request after the wait', async () => {
    const complete = jest
      .fn()
      .mockRejectedValueOnce(inProgress())
      .mockResolvedValueOnce(ACCEPTED);
    const sleep = jest.fn().mockResolvedValue(undefined);
    const run = new PracticeCompletion(clientWith(complete), RUN, { sleep });

    await expect(run.submit(true)).resolves.toEqual(ACCEPTED);
    const [a, b] = sentRequests(complete);
    expect(b).toBe(a);
    expect(sleep).toHaveBeenCalledWith(1000);
  });

  it('gives up after a bounded number of attempts and keeps the event id', async () => {
    const complete = jest.fn().mockRejectedValue(inProgress());
    const sleep = jest.fn().mockResolvedValue(undefined);
    const run = new PracticeCompletion(clientWith(complete), RUN, { sleep });

    await expect(run.submit(null)).rejects.toMatchObject({
      code: 'write_in_progress',
    });
    expect(complete).toHaveBeenCalledTimes(WRITE_RETRY_ATTEMPTS);
    const ids = new Set(sentRequests(complete).map(r => r.completion_event_id));
    expect(ids.size).toBe(1);
  });
});

describe('sendFeedback', () => {
  it('sends the vote', async () => {
    const setFeedback = jest.fn().mockResolvedValue(undefined);
    await sendFeedback({ setFeedback } as unknown as RRClientV11, 'c1', true);
    expect(setFeedback).toHaveBeenCalledWith('c1', true);
  });

  it('drops completion_not_found silently with a log', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const setFeedback = jest
      .fn()
      .mockRejectedValue(new RRApiErrorV11('completion_not_found', 'gone'));
    await expect(
      sendFeedback({ setFeedback } as unknown as RRClientV11, 'c1', false),
    ).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('completion_not_found'),
    );
    warn.mockRestore();
  });

  it('rethrows any other failure', async () => {
    const setFeedback = jest
      .fn()
      .mockRejectedValue(new RRApiErrorV11('network_error', 'offline'));
    await expect(
      sendFeedback({ setFeedback } as unknown as RRClientV11, 'c1', null),
    ).rejects.toMatchObject({ code: 'network_error' });
  });
});
