/**
 * The OS "Reduce Motion" setting, kept current while the screen is mounted
 * (handoff V1.1 §9, §14: turn the Map pulse off for reduced motion).
 *
 * Starts as `true` until the OS answers, so nothing animates before we know
 * it is allowed. A failed query keeps motion off.
 */

import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * The OS setting, or null until the OS has answered. A failed query counts
 * as "reduce" (true).
 */
export function useOsReduceMotion(): boolean | null {
  const [reduce, setReduce] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(on => {
        if (active) setReduce(on);
      })
      .catch(() => {
        if (active) setReduce(true);
      });
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      on => {
        if (active) setReduce(on);
      },
    );
    return () => {
      active = false;
      sub?.remove();
    };
  }, []);

  return reduce;
}

/** The OS setting, treated as "reduce" until the OS answers. */
export function useReduceMotion(): boolean {
  return useOsReduceMotion() ?? true;
}
