/**
 * Every session end drops user-scoped Reflection Room data (handoff V1.1 §14
 * data handling), so the next account on this device never sees the previous
 * account's derived patterns or motif session.
 */

import { act, render } from '@testing-library/react-native';
import React from 'react';

const mockReset = jest.fn().mockResolvedValue(undefined);
jest.mock('@features/reflection-room/v11', () => ({
  resetReflectionRoomV11: () => mockReset(),
}));

jest.mock('@services/api', () => ({
  authApiService: {
    signOut: jest.fn().mockResolvedValue(undefined),
    clearTokens: jest.fn().mockResolvedValue(undefined),
    deleteAccount: jest.fn().mockResolvedValue({ success: true }),
  },
}));

const mockIsAuthenticated = jest.fn();
jest.mock('@services/tokenManager', () => ({
  tokenManager: { isAuthenticated: () => mockIsAuthenticated() },
}));

jest.mock('@services/PushNotificationService', () => ({
  __esModule: true,
  default: { unregisterDevice: jest.fn().mockResolvedValue(undefined) },
}));

import { SessionProvider, useSession } from '@context/SessionContext';
import { authEvents } from '@services/authEvents';

type Session = ReturnType<typeof useSession>;

async function renderSession(restored: boolean): Promise<{ current: Session }> {
  mockIsAuthenticated.mockResolvedValue(restored);
  const ref = {} as { current: Session };
  const Probe = () => {
    ref.current = useSession();
    return null;
  };
  render(
    <SessionProvider>
      <Probe />
    </SessionProvider>,
  );
  await act(async () => {});
  return ref;
}

beforeEach(() => mockReset.mockClear());

describe('SessionContext clears Reflection Room data on session end', () => {
  it('keeps it when a session is restored at launch', async () => {
    const session = await renderSession(true);
    expect(session.current.state.isAuthenticated).toBe(true);
    expect(mockReset).not.toHaveBeenCalled();
  });

  it('clears it at launch when no session is restored', async () => {
    await renderSession(false);
    expect(mockReset).toHaveBeenCalledTimes(1);
  });

  it('clears it on sign-out', async () => {
    const session = await renderSession(true);
    await act(async () => {
      await session.current.signOut();
    });
    expect(mockReset).toHaveBeenCalledTimes(1);
    expect(session.current.state.isAuthenticated).toBe(false);
  });

  it('clears it on account deletion', async () => {
    const session = await renderSession(true);
    await act(async () => {
      await session.current.deleteAccount();
    });
    expect(mockReset).toHaveBeenCalledTimes(1);
  });

  it('clears it on forced logout (401 / refresh failure)', async () => {
    const session = await renderSession(true);
    await act(async () => {
      authEvents.emitSessionExpired();
    });
    expect(mockReset).toHaveBeenCalledTimes(1);
    expect(session.current.state.isAuthenticated).toBe(false);
  });

  it('on forced logout, clears the tokens before the user data', async () => {
    const { authApiService } = jest.requireMock('@services/api') as {
      authApiService: { clearTokens: jest.Mock };
    };
    const order: string[] = [];
    authApiService.clearTokens.mockImplementationOnce(async () => {
      await Promise.resolve();
      order.push('tokens');
    });
    mockReset.mockImplementationOnce(async () => {
      order.push('userData');
    });
    await renderSession(true);
    await act(async () => {
      authEvents.emitSessionExpired();
    });
    expect(order).toEqual(['tokens', 'userData']);
  });

  it('on forced logout, still clears the user data when clearing tokens fails', async () => {
    const { authApiService } = jest.requireMock('@services/api') as {
      authApiService: { clearTokens: jest.Mock };
    };
    authApiService.clearTokens.mockRejectedValueOnce(new Error('keychain'));
    await renderSession(true);
    await act(async () => {
      authEvents.emitSessionExpired();
    });
    expect(mockReset).toHaveBeenCalledTimes(1);
  });

  it('still logs out when clearing fails', async () => {
    const session = await renderSession(true);
    mockReset.mockRejectedValueOnce(new Error('storage'));
    await act(async () => {
      await session.current.signOut();
    });
    expect(session.current.state.isAuthenticated).toBe(false);
  });
});
