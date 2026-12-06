/**
 * Private Mode reveal state for one screen (handoff V1.1 §14: "Mask
 * specifics until Reveal; clear revealed state on exit/background").
 *
 * With Private Mode on, the screen starts masked. Reveal shows the specifics
 * until the screen loses focus (navigating away or back) or the app leaves
 * the foreground ('background', or 'inactive' so the app-switcher snapshot
 * is masked too). Every new visit starts masked again.
 */

import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useUserPrefsState } from '../state/useReflectionRoomPrefs';

import type { RevealSurface } from './preferences';

import { getPreferencesStore, getPrefsClient } from './index';

export interface PrivateReveal {
  /** True when specifics must be hidden. Always false with Private Mode off. */
  masked: boolean;
  reveal: () => void;
}

export function usePrivateReveal(privateMode: boolean): PrivateReveal {
  const [revealed, setRevealed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      return () => setRevealed(false);
    }, []),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      if (next !== 'active') setRevealed(false);
    });
    return () => sub?.remove();
  }, []);

  const reveal = useCallback(() => setRevealed(true), []);
  return { masked: privateMode && !revealed, reveal };
}

/**
 * A Reflection Room screen's Private Mode state: the user's private_mode
 * flag plus this screen's reveal. Reveal also sends the backend's
 * private-mode telemetry beacon (surface only, never content) for the
 * surfaces it accepts; a failed beacon is ignored.
 *
 * Fails closed: until the flags are loaded (idle, loading) or when reading
 * them failed, the screen is masked as if Private Mode were on, so a
 * snapshot already held in memory is never shown before we know the user
 * allows it. On a read failure Reveal also retries the flags.
 */
export function useRoomPrivacy(surface: RevealSurface | null): PrivateReveal {
  const { prefs, status } = useUserPrefsState();
  const flagsLoaded = status === 'loaded';
  const { masked, reveal } = usePrivateReveal(
    !flagsLoaded || prefs.private_mode,
  );
  const sendBeacon = flagsLoaded && prefs.private_mode;
  const failed = status === 'error';
  const revealAndReport = useCallback(() => {
    reveal();
    if (failed) {
      getPreferencesStore()
        .load()
        .catch(() => undefined);
    }
    // The beacon counts Private Mode reveals only; a reveal while the flags
    // are unknown is not one.
    if (surface !== null && sendBeacon) {
      getPrefsClient()
        .sendRevealBeacon(surface)
        .catch(() => undefined);
    }
  }, [reveal, surface, sendBeacon, failed]);
  return { masked, reveal: revealAndReport };
}
