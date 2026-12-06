/**
 * Reflection Room user preferences (handoff V1.1 §14 "Private Mode and
 * accessibility").
 *
 * The flags live on the backend (`GET /me/preferences`, user personalization
 * record): `reduced_motion`, `private_mode`, `no_breathwork` (the last one is
 * applied server-side when recommending practices). The app reads them once
 * per signed-in session into one PreferencesStore and forgets them on
 * sign-out with the rest of the Reflection Room data.
 *
 * Until the flags arrive, or when reading them fails, the store holds the
 * defaults (all false) with status idle/loading/error; screens read the
 * status and keep Private Mode on (masked) until it is 'loaded'
 * (useRoomPrivacy). The flags are cached for the session: a change made
 * elsewhere (PUT /me/preferences/flags, a future Settings toggle) shows up
 * after the next sign-in, or after clear() + load(). In the 'error' state
 * every screen mount (and Reveal) retries the read. The OS Reduce Motion setting is combined with the
 * user flag in useReflectionRoomPrefs, so motion is still off when the OS
 * asks for it.
 */

import { API_CONFIG } from '@constants/config';
import { BaseApiService } from '@services/api/base';

export interface RRUserPrefs {
  no_breathwork: boolean;
  reduced_motion: boolean;
  private_mode: boolean;
}

/** Surfaces the backend accepts for the private-mode reveal beacon. */
export type RevealSurface = 'echo_signature' | 'mirror_moment';

export const DEFAULT_USER_PREFS: RRUserPrefs = Object.freeze({
  no_breathwork: false,
  reduced_motion: false,
  private_mode: false,
});

const FLAG_KEYS: readonly (keyof RRUserPrefs)[] = [
  'no_breathwork',
  'reduced_motion',
  'private_mode',
];

type Obj = Record<string, unknown>;

function asObj(v: unknown): Obj | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
    ? (v as Obj)
    : null;
}

/**
 * Reads `{ success, data: { flags } }` or bare `{ flags }`. A missing flag is
 * false (the backend default); a flag of the wrong type, or no flags object,
 * makes the whole payload unusable (null).
 */
export function parsePreferences(body: unknown): RRUserPrefs | null {
  const root = asObj(body);
  if (root === null) return null;
  const data = asObj(root.data) ?? root;
  const flags = asObj(data.flags);
  if (flags === null) return null;
  const out: RRUserPrefs = { ...DEFAULT_USER_PREFS };
  for (const key of FLAG_KEYS) {
    const value = flags[key];
    if (value === undefined) continue;
    if (typeof value !== 'boolean') return null;
    out[key] = value;
  }
  return out;
}

// ── Clients ───────────────────────────────────────────────────────────────

export interface PrefsClient {
  getPreferences(): Promise<RRUserPrefs>;
  /** Telemetry: private-mode content was revealed (no content is sent). */
  sendRevealBeacon(surface: RevealSurface): Promise<void>;
}

const EP = API_CONFIG.ENDPOINTS.REFLECTION_ROOM;

export class RealPrefsClient extends BaseApiService implements PrefsClient {
  async getPreferences(): Promise<RRUserPrefs> {
    const prefs = parsePreferences(await this.get(EP.PREFERENCES, true));
    if (prefs === null) {
      throw new Error('Unexpected GET /me/preferences response');
    }
    return prefs;
  }

  async sendRevealBeacon(surface: RevealSurface): Promise<void> {
    await this.post(EP.PRIVATE_MODE_REVEAL, { surface }, true);
  }
}

export class MockPrefsClient implements PrefsClient {
  private readonly prefs: RRUserPrefs;

  constructor(overrides: Partial<RRUserPrefs> = {}) {
    this.prefs = { ...DEFAULT_USER_PREFS, ...overrides };
  }

  async getPreferences(): Promise<RRUserPrefs> {
    return this.prefs;
  }

  async sendRevealBeacon(_surface: RevealSurface): Promise<void> {
    return undefined;
  }
}

// ── Store ─────────────────────────────────────────────────────────────────

export interface PreferencesState {
  prefs: RRUserPrefs;
  status: 'idle' | 'loading' | 'loaded' | 'error';
}

type Listener = (state: PreferencesState) => void;

const INITIAL: PreferencesState = Object.freeze({
  prefs: DEFAULT_USER_PREFS,
  status: 'idle',
});

export class PreferencesStore {
  private state: PreferencesState = INITIAL;
  private listeners = new Set<Listener>();
  private inFlight: Promise<void> | null = null;
  /** Bumped by clear(); a load started under an older generation is dropped. */
  private generation = 0;

  constructor(private readonly client: PrefsClient) {}

  getState(): PreferencesState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Load the flags once; concurrent calls share one request. */
  load(): Promise<void> {
    if (this.state.status === 'loaded') return Promise.resolve();
    if (this.inFlight !== null) return this.inFlight;
    const gen = this.generation;
    this.set({ ...this.state, status: 'loading' });
    const run = this.client
      .getPreferences()
      .then(prefs => {
        if (gen === this.generation) this.set({ prefs, status: 'loaded' });
      })
      .catch(() => {
        // Keep whatever we had (defaults); a later load() retries.
        if (gen === this.generation)
          this.set({ ...this.state, status: 'error' });
      })
      .finally(() => {
        if (gen === this.generation) this.inFlight = null;
      });
    this.inFlight = run;
    return run;
  }

  /** Forget the user's flags (sign-out, account switch). */
  clear(): void {
    this.generation += 1;
    this.inFlight = null;
    this.set(INITIAL);
  }

  private set(next: PreferencesState): void {
    this.state = next;
    this.listeners.forEach(l => l(next));
  }
}
