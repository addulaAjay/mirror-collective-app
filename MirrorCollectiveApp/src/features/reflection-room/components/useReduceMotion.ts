/**
 * The OS "Reduce Motion" setting, kept current while the screen is mounted
 * (handoff V1.1 §9, §14: turn the Map pulse off for reduced motion).
 *
 * Starts as `true` until the OS answers, so nothing animates before we know
 * it is allowed. A failed query keeps motion off.
 */

import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(true);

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
