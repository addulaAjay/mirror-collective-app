/**
 * GET /api/pledge/state for a screen: loads on focus (so returning from the
 * vote flow shows the new phase), exposes loading/error and a refresh.
 * Keeps the last good state while a refresh is in flight or fails.
 */

import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';

import { PledgeApiError } from './client';
import { getPledgeClient } from './clientRegistry';
import type { PledgeState } from './types';

export interface PledgeStateResult {
  state: PledgeState | null;
  loading: boolean;
  error: PledgeApiError | null;
  refresh: () => Promise<void>;
}

function asPledgeError(err: unknown): PledgeApiError {
  return err instanceof PledgeApiError
    ? err
    : new PledgeApiError('unknown', String((err as Error)?.message ?? err));
}

export function usePledgeState(): PledgeStateResult {
  const [state, setState] = useState<PledgeState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<PledgeApiError | null>(null);
  const mounted = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const next = await getPledgeClient().getState();
      if (!mounted.current || id !== requestId.current) return;
      setState(next);
      setError(null);
    } catch (err) {
      if (!mounted.current || id !== requestId.current) return;
      setError(asPledgeError(err));
    } finally {
      if (mounted.current && id === requestId.current) setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh().catch(() => undefined);
    }, [refresh]),
  );

  return { state, loading, error, refresh };
}
