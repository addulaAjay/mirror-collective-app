import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  ReactNode,
  useRef,
  useCallback,
  useMemo,
} from 'react';

import { resetReflectionRoomV11 } from '@features/reflection-room/v11';
import { authApiService } from '@services/api';
import { authEvents } from '@services/authEvents';
import PushNotificationService from '@services/PushNotificationService';
import { tokenManager } from '@services/tokenManager';

// Types
interface SessionState {
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
}

interface SessionContextType {
  state: SessionState;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    phoneNumber?: string,
    termsAcceptedAt?: string,
  ) => Promise<void>;
  signIn: (email: string, password: string) => Promise<any>; // Returns full response for UserContext to use
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (
    email: string,
    resetCode: string,
    newPassword: string,
  ) => Promise<void>;
  clearError: () => void;
  setLoading: (isLoading: boolean) => void;
  setAuthenticated: () => void;
}

// Action Types
type SessionAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_INITIALIZED'; payload: boolean }
  | { type: 'LOGIN_SUCCESS' }
  | { type: 'LOGOUT_SUCCESS' }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' };

/**
 * Drop user-scoped data held outside the auth tokens (Reflection Room derived
 * patterns and motif session) so the next account on this device never sees
 * it. Best-effort: a storage failure must never block logout.
 */
const clearUserScopedData = async (): Promise<void> => {
  try {
    await resetReflectionRoomV11();
  } catch (error) {
    if (__DEV__) console.warn('Clearing user-scoped data failed:', error);
  }
};

// Initial State
const initialState: SessionState = {
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  error: null,
};

// Reducer
const sessionReducer = (
  state: SessionState,
  action: SessionAction,
): SessionState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_INITIALIZED':
      return { ...state, isInitialized: action.payload };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    case 'LOGOUT_SUCCESS':
      return {
        ...state,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

// Context
const SessionContext = createContext<SessionContextType | undefined>(undefined);

// Provider Component
interface SessionProviderProps {
  children: ReactNode;
}

export const SessionProvider = ({ children }: SessionProviderProps) => {
  const [state, dispatch] = useReducer(sessionReducer, initialState);
  const isMountedRef = useRef(true);
  const initializationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const safeDispatch = useCallback((action: SessionAction) => {
    if (isMountedRef.current) {
      dispatch(action);
    }
  }, []);

  // Initialize authentication state
  useEffect(() => {
    let isInitializing = true;

    const initializeAuth = async () => {
      try {
        if (!isMountedRef.current) return;

        safeDispatch({ type: 'SET_LOADING', payload: true });

        // Restore session from persisted tokens. tokenManager.isAuthenticated()
        // will silently refresh an expired access token using the refresh token,
        // so the user-perceived session lasts as long as Cognito's refresh
        // token (default 30 days) instead of getting cleared on every cold start.
        let restored = false;
        try {
          restored = await tokenManager.isAuthenticated();
        } catch (error) {
          if (__DEV__) {
            console.warn('Session restore check failed:', error);
          }
        }

        if (!restored) {
          // A previous account's persisted data must not carry over.
          await clearUserScopedData();
        }
        if (!isMountedRef.current || !isInitializing) return;
        safeDispatch({ type: restored ? 'LOGIN_SUCCESS' : 'LOGOUT_SUCCESS' });
      } catch (error) {
        console.error('Auth initialization error:', error);
        if (isMountedRef.current && isInitializing) {
          safeDispatch({ type: 'LOGOUT_SUCCESS' });
        }
      } finally {
        if (isMountedRef.current && isInitializing) {
          safeDispatch({ type: 'SET_LOADING', payload: false });
          safeDispatch({ type: 'SET_INITIALIZED', payload: true });
        }
        isInitializing = false;
      }
    };

    initializationTimeoutRef.current = setTimeout(() => {
      if (__DEV__) {
        console.warn('Auth initialization timeout, forcing completion');
      }
      if (isMountedRef.current && isInitializing) {
        isInitializing = false;
        safeDispatch({ type: 'SET_LOADING', payload: false });
        safeDispatch({ type: 'SET_INITIALIZED', payload: true });
        safeDispatch({ type: 'LOGOUT_SUCCESS' });
      }
    }, 5000);

    initializeAuth();

    return () => {
      isMountedRef.current = false;
      isInitializing = false;
      if (initializationTimeoutRef.current) {
        clearTimeout(initializationTimeoutRef.current);
      }
    };
  }, [safeDispatch]);

  // Force logout whenever the API layer signals session expiry (401 / token refresh failure)
  useEffect(() => {
    const unsubscribe = authEvents.onSessionExpired(() => {
      if (isMountedRef.current) {
        // Tokens first, so nothing started after the user data is cleared
        // can still carry the old account's token.
        authApiService
          .clearTokens()
          .catch(() => {})
          .then(clearUserScopedData);
        safeDispatch({ type: 'LOGOUT_SUCCESS' });
      }
    });
    return unsubscribe;
  }, [safeDispatch]);

  const signUp = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      phoneNumber?: string,
      termsAcceptedAt?: string,
    ) => {
      if (!isMountedRef.current) return;
      try {
        safeDispatch({ type: 'SET_LOADING', payload: true });
        safeDispatch({ type: 'CLEAR_ERROR' });

        const response = await authApiService.signUp({
          fullName: fullName.trim(),
          email: email.toLowerCase().trim(),
          password,
          phoneNumber: phoneNumber?.trim(),
          termsAcceptedAt,
        });

        if (!response.success) {
          const err = new Error(
            response.message || 'Registration failed',
          ) as Error & { statusCode?: number; errorCode?: string };
          err.statusCode = response.statusCode;
          err.errorCode = response.errorCode;
          throw err;
        }
        safeDispatch({ type: 'SET_LOADING', payload: false });
      } catch (error: any) {
        if (isMountedRef.current) {
          safeDispatch({
            type: 'SET_ERROR',
            payload: error.message || 'Registration failed',
          });
        }
        throw error;
      }
    },
    [safeDispatch],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!isMountedRef.current) return;
      try {
        safeDispatch({ type: 'SET_LOADING', payload: true });
        safeDispatch({ type: 'CLEAR_ERROR' });

        const response = await authApiService.signIn({
          email: email.toLowerCase().trim(),
          password,
        });

        if (response.success && response.data?.user && response.data?.tokens) {
          await authApiService.storeTokens({
            accessToken: response.data.tokens.accessToken,
            refreshToken: response.data.tokens.refreshToken,
          });
          if (isMountedRef.current) {
            safeDispatch({ type: 'LOGIN_SUCCESS' });
          }
          return response.data; // Return data for UserContext
        } else {
          throw new Error(response.message || 'Login failed');
        }
      } catch (error: any) {
        if (isMountedRef.current) {
          safeDispatch({
            type: 'SET_ERROR',
            payload: error.message || 'Login failed',
          });
        }
        throw error;
      }
    },
    [safeDispatch],
  );
  const signOut = useCallback(async () => {
    if (!isMountedRef.current) return;
    safeDispatch({ type: 'SET_LOADING', payload: true });

    // Push-unregister and the server sign-out call are best-effort and MUST NOT
    // block the user from actually logging out. Notably, unregisterDevice()
    // resolves the device token via messaging().registerDeviceForRemoteMessages(),
    // which can HANG indefinitely on the iOS Simulator (no APNs) — awaiting it
    // directly leaves the user stuck on the current screen with no way back to
    // sign-in. Time-box the whole remote cleanup so logout always proceeds.
    const remoteCleanup = (async () => {
      try {
        await PushNotificationService.unregisterDevice();
      } catch (error) {
        if (__DEV__) console.warn('Push unregistration failed:', error);
      }
      try {
        await authApiService.signOut();
      } catch (error) {
        if (__DEV__) console.warn('Server logout failed:', error);
      }
    })();
    await Promise.race([
      remoteCleanup,
      new Promise<void>(resolve => setTimeout(resolve, 3000)),
    ]);

    // Local token clear is fast and authoritative — it's what actually ends the
    // session. Always run it, then flip auth state so the navigator swaps to the
    // sign-in stack.
    try {
      await authApiService.clearTokens();
    } catch (error) {
      if (__DEV__) console.warn('Token clear failed during logout:', error);
    }
    await clearUserScopedData();
    if (isMountedRef.current) {
      safeDispatch({ type: 'LOGOUT_SUCCESS' });
    }
  }, [safeDispatch]);

  // Permanently delete the account (Apple 5.1.1(v)). Returns true on success so
  // the caller can decide what to surface; either way the session is cleared and
  // the app drops to the signed-out stack.
  const deleteAccount = useCallback(async (): Promise<boolean> => {
    if (!isMountedRef.current) return false;
    let ok = false;
    try {
      const response = await authApiService.deleteAccount();
      ok = response.success !== false;
    } catch (error) {
      if (__DEV__) console.warn('Account deletion request failed:', error);
    }
    try {
      await authApiService.clearTokens();
    } catch (error) {
      if (__DEV__)
        console.warn('Token clear failed during account delete:', error);
    }
    await clearUserScopedData();
    if (isMountedRef.current) {
      safeDispatch({ type: 'LOGOUT_SUCCESS' });
    }
    return ok;
  }, [safeDispatch]);

  const forgotPassword = useCallback(
    async (email: string) => {
      if (!isMountedRef.current) return;
      try {
        safeDispatch({ type: 'SET_LOADING', payload: true });
        safeDispatch({ type: 'CLEAR_ERROR' });
        const response = await authApiService.forgotPassword(
          email.toLowerCase().trim(),
        );
        if (!response.success)
          throw new Error(response.message || 'Failed to send reset email');
        safeDispatch({ type: 'SET_LOADING', payload: false });
      } catch (error: any) {
        if (isMountedRef.current) {
          safeDispatch({
            type: 'SET_ERROR',
            payload: error.message || 'Failed to send reset email',
          });
        }
        throw error;
      }
    },
    [safeDispatch],
  );

  const resetPassword = useCallback(
    async (email: string, resetCode: string, newPassword: string) => {
      if (!isMountedRef.current) return;
      try {
        safeDispatch({ type: 'SET_LOADING', payload: true });
        safeDispatch({ type: 'CLEAR_ERROR' });
        const response = await authApiService.resetPassword({
          email: email.toLowerCase().trim(),
          resetCode: resetCode.trim(),
          newPassword,
        });
        if (!response.success)
          throw new Error(response.message || 'Failed to reset password');
        safeDispatch({ type: 'SET_LOADING', payload: false });
      } catch (error: any) {
        if (isMountedRef.current) {
          safeDispatch({
            type: 'SET_ERROR',
            payload: error.message || 'Failed to reset password',
          });
        }
        throw error;
      }
    },
    [safeDispatch],
  );

  const clearError = useCallback(() => {
    if (isMountedRef.current) {
      safeDispatch({ type: 'CLEAR_ERROR' });
    }
  }, [safeDispatch]);

  const setLoading = useCallback(
    (isLoading: boolean) => {
      if (isMountedRef.current) {
        safeDispatch({ type: 'SET_LOADING', payload: isLoading });
      }
    },
    [safeDispatch],
  );

  const setAuthenticated = useCallback(() => {
    if (isMountedRef.current) {
      safeDispatch({ type: 'LOGIN_SUCCESS' });
    }
  }, [safeDispatch]);

  // Memoized so consumers of useSession() only re-render when `state` actually
  // changes — not on every SessionProvider render. All handlers above are
  // useCallback-stable, so the value identity is stable across renders where
  // state is unchanged.
  const contextValue = useMemo<SessionContextType>(
    () => ({
      state,
      signUp,
      signIn,
      signOut,
      deleteAccount,
      forgotPassword,
      resetPassword,
      clearError,
      setLoading,
      setAuthenticated,
    }),
    [
      state,
      signUp,
      signIn,
      signOut,
      deleteAccount,
      forgotPassword,
      resetPassword,
      clearError,
      setLoading,
      setAuthenticated,
    ],
  );

  return (
    <SessionContext.Provider value={contextValue}>
      {children}
    </SessionContext.Provider>
  );
};

export const useSession = (): SessionContextType => {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
};

export default SessionContext;
