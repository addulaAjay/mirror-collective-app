/**
 * Reflection Room preferences for screens (handoff V1.1 §14 "Private Mode
 * and accessibility").
 *
 *  - `private_mode`, `no_breathwork`: the user's flags from
 *    `GET /me/preferences`, loaded once per signed-in session into the shared
 *    PreferencesStore (defaults, all false, until they arrive or if reading
 *    them fails). `no_breathwork` is applied by the backend; the app only
 *    reads it.
 *  - `reduced_motion`: on when the user flag is on OR the OS Reduce Motion
 *    setting is on. Until both answers are in (useReduceMotion starts on;
 *    the flags may still be loading) motion stays off, so nothing animates
 *    before we know it is allowed.
 *
 * Screens read preferences only through these hooks.
 */

import { useEffect, useSyncExternalStore } from 'react';

import { useOsReduceMotion } from '../components/useReduceMotion';
import { getPreferencesStore } from '../v11';
import type { PreferencesState, RRUserPrefs } from '../v11/preferences';

export interface ReflectionRoomPrefs extends RRUserPrefs {
  /**
   * True once both the OS setting and the user flags are known, so a
   * one-shot animation can wait for the final reduced_motion answer.
   */
  motion_known: boolean;
}

/** The user's stored flags only (no OS settings); loads them once. */
export function useUserPrefsState(): PreferencesState {
  const store = getPreferencesStore();
  const state = useSyncExternalStore(
    cb => store.subscribe(cb),
    () => store.getState(),
  );
  useEffect(() => {
    store.load().catch(() => undefined);
  }, [store]);
  return state;
}

export function useReflectionRoomPrefs(): ReflectionRoomPrefs {
  const { prefs, status } = useUserPrefsState();
  const osReduceMotion = useOsReduceMotion();
  const flagsKnown = status === 'loaded' || status === 'error';

  return {
    ...prefs,
    reduced_motion:
      prefs.reduced_motion || osReduceMotion !== false || !flagsKnown,
    motion_known: flagsKnown && osReduceMotion !== null,
  };
}
