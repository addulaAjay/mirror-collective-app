/**
 * Motif session persistence (handoff §8, §9): a valid session (rolling 24h)
 * skips the quiz; an expired or missing one sends the user to the quiz.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  clearMotifSession,
  isMotifSessionValid,
  loadValidMotifSession,
  saveMotifSession,
} from '../v11/motifSession';
import type { MotifSessionV11 } from '../v11/types';

// The global setup stubs AsyncStorage with no-op fns; use the package's
// in-memory mock so the round trip is real.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const session: MotifSessionV11 = {
  id: 'motif_demo_01',
  motif_id: 'pyramid',
  motif_name: 'Pyramid',
  why_text: 'Focus in. What matters most right now?',
  assigned_at: '2026-09-28T12:00:00Z',
  expires_at: '2026-09-29T12:00:00Z',
};

const at = (iso: string) => new Date(iso).getTime();

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('motif session', () => {
  it('is valid before expiry and invalid at or after it', () => {
    expect(isMotifSessionValid(session, at('2026-09-29T11:59:59Z'))).toBe(true);
    expect(isMotifSessionValid(session, at('2026-09-29T12:00:00Z'))).toBe(
      false,
    );
  });

  it('round-trips through storage while valid', async () => {
    await saveMotifSession(session);
    expect(await loadValidMotifSession(at('2026-09-28T18:00:00Z'))).toEqual(
      session,
    );
  });

  it('returns null once expired (back to the quiz)', async () => {
    await saveMotifSession(session);
    expect(await loadValidMotifSession(at('2026-09-29T12:00:01Z'))).toBeNull();
  });

  it('returns null when nothing is stored or the data is corrupt', async () => {
    expect(await loadValidMotifSession(at('2026-09-28T18:00:00Z'))).toBeNull();
    await AsyncStorage.setItem('rr.v11.motifSession', '{not json');
    expect(await loadValidMotifSession(at('2026-09-28T18:00:00Z'))).toBeNull();
    await AsyncStorage.setItem(
      'rr.v11.motifSession',
      JSON.stringify({ id: 'x' }),
    );
    expect(await loadValidMotifSession(at('2026-09-28T18:00:00Z'))).toBeNull();
  });

  it('clear removes it', async () => {
    await saveMotifSession(session);
    await clearMotifSession();
    expect(await loadValidMotifSession(at('2026-09-28T18:00:00Z'))).toBeNull();
  });
});
