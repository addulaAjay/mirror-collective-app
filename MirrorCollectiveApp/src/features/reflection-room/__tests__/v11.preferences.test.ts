/**
 * Reflection Room user preferences (handoff V1.1 §14 "Private Mode and
 * accessibility"): read from GET /me/preferences, cached once per session,
 * cleared on sign-out; failures keep the safe defaults.
 */

jest.mock('@services/tokenManager', () => ({
  __esModule: true,
  tokenManager: {
    getValidToken: jest.fn().mockResolvedValue('fake.jwt.token'),
  },
}));
jest.mock('@services/authEvents', () => ({
  __esModule: true,
  authEvents: { emitSessionExpired: jest.fn() },
}));

import {
  DEFAULT_USER_PREFS,
  MockPrefsClient,
  PreferencesStore,
  RealPrefsClient,
  parsePreferences,
} from '../v11/preferences';

const originalFetch = global.fetch;
afterAll(() => {
  (global as unknown as { fetch: typeof fetch }).fetch = originalFetch;
});

function mockFetch(status: number, body: unknown): jest.Mock {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: 'mocked',
    json: jest.fn().mockResolvedValue(body),
    text: jest.fn().mockResolvedValue(JSON.stringify(body)),
  });
  (global as unknown as { fetch: jest.Mock }).fetch = fetchMock;
  return fetchMock;
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('parsePreferences', () => {
  it('reads the flags inside the backend envelope', () => {
    expect(
      parsePreferences({
        success: true,
        data: {
          flags: {
            no_breathwork: true,
            reduced_motion: false,
            private_mode: true,
          },
          disallow_types: [],
        },
      }),
    ).toEqual({
      no_breathwork: true,
      reduced_motion: false,
      private_mode: true,
    });
  });

  it('reads bare flags and defaults missing ones to false', () => {
    expect(parsePreferences({ flags: { private_mode: true } })).toEqual({
      no_breathwork: false,
      reduced_motion: false,
      private_mode: true,
    });
  });

  it.each([
    null,
    'nope',
    {},
    { data: {} },
    { flags: { private_mode: 'yes' } },
    { success: false, error: 'boom' },
  ])('rejects an unusable payload %p', body => {
    expect(parsePreferences(body)).toBeNull();
  });
});

describe('RealPrefsClient', () => {
  it('GETs /api/me/preferences', async () => {
    const fetchMock = mockFetch(200, {
      success: true,
      data: { flags: { private_mode: true } },
    });
    const prefs = await new RealPrefsClient().getPreferences();
    expect(String(fetchMock.mock.calls[0][0])).toMatch(
      /\/api\/me\/preferences$/,
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('GET');
    expect(prefs.private_mode).toBe(true);
  });

  it('throws on an unusable response instead of guessing', async () => {
    mockFetch(200, { success: true, data: { nope: 1 } });
    await expect(new RealPrefsClient().getPreferences()).rejects.toThrow();
  });

  it('sends the private-mode reveal beacon with the surface only', async () => {
    const fetchMock = mockFetch(204, {});
    await new RealPrefsClient().sendRevealBeacon('echo_signature');
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/me\/private-mode\/reveal$/);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ surface: 'echo_signature' });
  });
});

describe('PreferencesStore', () => {
  it('starts with safe defaults and loads the user flags once', async () => {
    const client = new MockPrefsClient({ private_mode: true });
    const spy = jest.spyOn(client, 'getPreferences');
    const store = new PreferencesStore(client);
    expect(store.getState()).toEqual({
      prefs: DEFAULT_USER_PREFS,
      status: 'idle',
    });

    await Promise.all([store.load(), store.load()]);
    await store.load();

    expect(spy).toHaveBeenCalledTimes(1);
    expect(store.getState()).toEqual({
      prefs: { ...DEFAULT_USER_PREFS, private_mode: true },
      status: 'loaded',
    });
  });

  it('a failed load keeps the defaults and can be retried', async () => {
    const client = new MockPrefsClient();
    jest
      .spyOn(client, 'getPreferences')
      .mockRejectedValueOnce(new Error('offline'));
    const store = new PreferencesStore(client);

    await store.load();
    expect(store.getState()).toEqual({
      prefs: DEFAULT_USER_PREFS,
      status: 'error',
    });

    await store.load();
    expect(store.getState().status).toBe('loaded');
  });

  it('clear() forgets the user and drops a response still in flight', async () => {
    const client = new MockPrefsClient();
    const d = deferred<typeof DEFAULT_USER_PREFS>();
    jest.spyOn(client, 'getPreferences').mockReturnValueOnce(d.promise);
    const store = new PreferencesStore(client);
    const listener = jest.fn();
    store.subscribe(listener);

    const pending = store.load();
    store.clear();
    d.resolve({ ...DEFAULT_USER_PREFS, private_mode: true });
    await pending;

    expect(store.getState()).toEqual({
      prefs: DEFAULT_USER_PREFS,
      status: 'idle',
    });
    expect(listener).toHaveBeenCalled();
  });
});
