/**
 * JourneyContext — the assigned motif for the Reflection Room entry screens
 * (Landing → Today's Motif / hub) and the first-time Welcome flag.
 *
 * The pattern snapshot is not here: Echo Signature, Echo Map and Mirror
 * Moment read the shared rr-1.1 SnapshotStore (v11/index.ts). The motif is
 * set from the persisted rr-1.1 motif session (v11/roomEntry.ts) and is
 * dropped with the rest of the user's Reflection Room data on every session
 * end (resetReflectionRoomV11 → onReflectionRoomReset), so the next account
 * on this device never sees it (handoff §14 data handling).
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import type { MotifPayload } from '../api/types';
import { onReflectionRoomReset } from '../v11';

import { hasSeenWelcome, markWelcomeSeen } from './welcomeFlag';

interface JourneyState {
  sessionId: string | null;
  motif: MotifPayload | null;
}

interface JourneyContextValue extends JourneyState {
  /** True once we've checked AsyncStorage. Avoids a flash of "first-time" UX. */
  welcomeChecked: boolean;
  /** True if the user has completed the 3-overlay welcome before. */
  welcomeSeen: boolean;
  /** Persist welcome-seen and update in-memory state. */
  setWelcomeSeen: () => Promise<void>;
  /** Replace the cached session+motif (e.g. after /reflection/quiz). */
  setSession: (session: { sessionId: string; motif: MotifPayload }) => void;
  /** Fully clear the journey (e.g. on session expiry or sign-out). */
  reset: () => void;
}

const JourneyContext = createContext<JourneyContextValue | null>(null);

interface JourneyProviderProps {
  children: React.ReactNode;
  /** Optional initial state — useful for tests. Production code never sets this. */
  initialState?: Partial<JourneyState>;
  /** Optional initial welcome-seen value — bypasses AsyncStorage for tests. */
  initialWelcomeSeen?: boolean;
}

export const JourneyProvider: React.FC<JourneyProviderProps> = ({
  children,
  initialState,
  initialWelcomeSeen,
}) => {
  const [state, setState] = useState<JourneyState>({
    sessionId: initialState?.sessionId ?? null,
    motif: initialState?.motif ?? null,
  });
  const [welcomeChecked, setWelcomeChecked] = useState(
    initialWelcomeSeen !== undefined,
  );
  const [welcomeSeen, setWelcomeSeenState] = useState(
    initialWelcomeSeen ?? false,
  );

  useEffect(() => {
    if (initialWelcomeSeen !== undefined) return;
    let cancelled = false;
    void hasSeenWelcome().then(seen => {
      if (cancelled) return;
      setWelcomeSeenState(seen);
      setWelcomeChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, [initialWelcomeSeen]);

  const setWelcomeSeen = useCallback(async () => {
    setWelcomeSeenState(true);
    await markWelcomeSeen();
  }, []);

  const setSession = useCallback(
    ({ sessionId, motif }: { sessionId: string; motif: MotifPayload }) => {
      setState(prev => ({ ...prev, sessionId, motif }));
    },
    [],
  );

  const reset = useCallback(() => {
    setState({ sessionId: null, motif: null });
  }, []);

  useEffect(() => onReflectionRoomReset(reset), [reset]);

  const value = useMemo<JourneyContextValue>(
    () => ({
      ...state,
      welcomeChecked,
      welcomeSeen,
      setWelcomeSeen,
      setSession,
      reset,
    }),
    [state, welcomeChecked, welcomeSeen, setWelcomeSeen, setSession, reset],
  );

  return (
    <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>
  );
};

export function useJourney(): JourneyContextValue {
  const value = useContext(JourneyContext);
  if (!value) {
    throw new Error('useJourney must be used inside a JourneyProvider');
  }
  return value;
}
