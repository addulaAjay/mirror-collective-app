/**
 * While the shown snapshot says extraction is still running, refetch it with
 * bounded backoff so new patterns appear without the user leaving the screen
 * (handoff V1.1 §14 "processing or Retry"; extraction runs async via a queue,
 * so pending is normal right after chatting).
 *
 * Polls only while the screen is focused; blur, unmount or a non-pending
 * snapshot cancels the pending timer. After the last delay it stops, and the
 * screen's Retry remains the way to ask again.
 */

import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

/** 5s, 10s, 20s after the pending snapshot is first shown, then stop. */
export const PENDING_POLL_DELAYS_MS: readonly number[] = [
  5_000, 10_000, 20_000,
];

export function usePendingAnalysisPoll(
  pending: boolean,
  refresh: () => Promise<void>,
): void {
  useFocusEffect(
    useCallback(() => {
      if (!pending) return undefined;
      let cancelled = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      let attempt = 0;

      const schedule = (): void => {
        if (cancelled || attempt >= PENDING_POLL_DELAYS_MS.length) return;
        timer = setTimeout(() => {
          attempt += 1;
          // The store records failures itself; keep polling until the budget
          // runs out or the snapshot stops being pending.
          refresh()
            .catch(() => undefined)
            .finally(schedule);
        }, PENDING_POLL_DELAYS_MS[attempt]);
      };

      schedule();
      return () => {
        cancelled = true;
        if (timer !== null) clearTimeout(timer);
      };
    }, [pending, refresh]),
  );
}
