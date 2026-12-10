/**
 * Tests for JourneyContext — session mutations update the context. The V1
 * snapshot cache is gone: the rr-1.1 SnapshotStore holds the snapshot.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import React from 'react';

import type { MotifPayload } from '../api/types';
import { JourneyProvider, useJourney } from '../state/JourneyContext';
import { resetReflectionRoomV11 } from '../v11';

const mockMotif: MotifPayload = {
  motif_id: 'spiral',
  motif_name: 'Spiral',
  icon: '🌀',
  element: 'Fire',
  tone_tag: 'Evolution / Integration',
  why_text: 'Test why',
  room_skin: 'Spiral Room',
  scores: { evolution: 4 },
  explanation: ['Q3=spiral'],
  override_allowed: false,
};

describe('JourneyContext', () => {
  beforeEach(() => {
    (AsyncStorage.getItem as jest.Mock).mockReset();
    (AsyncStorage.setItem as jest.Mock).mockReset();
  });

  function wrapper({ children }: { children: React.ReactNode }) {
    return <JourneyProvider>{children}</JourneyProvider>;
  }

  it('setSession updates sessionId + motif', async () => {
    const { result } = renderHook(() => useJourney(), { wrapper });

    act(() => {
      result.current.setSession({ sessionId: 'sess-1', motif: mockMotif });
    });

    expect(result.current.sessionId).toBe('sess-1');
    expect(result.current.motif).toEqual(mockMotif);
  });

  it('reset clears session and motif', async () => {
    const { result } = renderHook(() => useJourney(), { wrapper });

    act(() => {
      result.current.setSession({ sessionId: 'sess-1', motif: mockMotif });
    });
    expect(result.current.sessionId).toBe('sess-1');

    act(() => {
      result.current.reset();
    });

    expect(result.current.sessionId).toBeNull();
    expect(result.current.motif).toBeNull();
    expect('snapshot' in result.current).toBe(false);
    expect('setSnapshot' in result.current).toBe(false);
  });

  it('useJourney throws when used outside the provider', () => {
    const { result } = renderHook(() => {
      try {
        return useJourney();
      } catch (e) {
        return e;
      }
    });
    expect(result.current).toBeInstanceOf(Error);
    expect((result.current as Error).message).toMatch(/JourneyProvider/);
  });

  it('drops the motif when the session ends (resetReflectionRoomV11)', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    const { result } = renderHook(() => useJourney(), { wrapper });
    act(() => result.current.setSession({ sessionId: 's1', motif: mockMotif }));
    expect(result.current.motif?.motif_id).toBe('spiral');
    await act(async () => {
      await resetReflectionRoomV11();
    });
    expect(result.current.motif).toBeNull();
    expect(result.current.sessionId).toBeNull();
  });
});
