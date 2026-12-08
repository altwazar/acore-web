import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { createTestQueryClient } from '../../app-providers';
import authToken from '../../test/fixtures/auth-token.json';
import { server } from '../../test/server';
import { dropStoredSession, readStoredSession, storeSession } from './model';
import { currentSession, expireSession, logout, reloadSession, useLogin, useSession } from './use-auth';

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

function stubLogin() {
  server.use(http.post('/api/v1/auth/token', () => HttpResponse.json(authToken)));
}

describe('session store', () => {
  it('publishes the session of a successful login to storage and to useSession', async () => {
    stubLogin();
    const { result } = renderHook(() => useLogin(), { wrapper });

    await result.current.mutateAsync({ username: 'TESTUSER', password: 'passuser' });

    expect(currentSession()).toEqual({
      token: authToken.data.token,
      username: 'TESTUSER',
      expiresAt: authToken.data.expiresAt,
    });
    expect(readStoredSession()).toEqual(currentSession());

    const probe = renderHook(() => useSession(), { wrapper });
    await waitFor(() => expect(probe.result.current).toEqual(currentSession()));
  });

  it('forgets the session on logout', async () => {
    stubLogin();
    const { result } = renderHook(() => useLogin(), { wrapper });
    await result.current.mutateAsync({ username: 'TESTUSER', password: 'passuser' });

    logout();

    expect(currentSession()).toBeNull();
    expect(readStoredSession()).toBeNull();
  });

  it('drops a session the server rejected with a 401', () => {
    storeSession({ token: 't0ken', username: 'X', expiresAt: '2099-01-01T00:00:00Z' });
    reloadSession();
    expireSession();
    expect(currentSession()).toBeNull();
    expect(readStoredSession()).toBeNull();
  });

  it('re-reads the storage when tests or another tab moved it', () => {
    dropStoredSession();
    reloadSession();
    expect(currentSession()).toBeNull();

    storeSession({ token: 't0ken', username: 'X', expiresAt: '2099-01-01T00:00:00Z' });
    reloadSession();
    expect(currentSession()?.username).toBe('X');
  });
});
