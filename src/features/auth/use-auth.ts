import { useMutation } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { fetchToken } from './api';
import { dropStoredSession, readStoredSession, storeSession } from './model';
import type { LoginForm, Session } from './model';

// The copy of the session the UI renders. model.ts only reads and writes the
// storage; every change of the sign-in state — login, logout, a 401 noticed in
// flight — goes through this module, so the header, the guards and the API
// calls never disagree. Each test file gets a fresh module instance (Vitest
// isolates per file), so the module-level store cannot leak between tests.
let current: Session | null = readStoredSession();
const listeners = new Set<() => void>();

function publish(next: Session | null): void {
  current = next;
  for (const listener of listeners) listener();
}

// The guard runs in beforeLoad, outside React — it reads the same copy.
export function currentSession(): Session | null {
  return current;
}

// Tests write the storage behind the store's back; this re-reads it.
export function reloadSession(): void {
  publish(readStoredSession());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, currentSession);
}

// Sign-in as a mutation: the component gets isPending and the ApiError of the
// refusal (401/403/429) to label it. On success the session goes to storage
// and into the store before the caller navigates.
export function useLogin() {
  return useMutation({
    mutationFn: async (form: LoginForm): Promise<Session> => {
      const card = await fetchToken(form.username, form.password);
      const session: Session = {
        token: card.token,
        username: card.account.username,
        expiresAt: card.expiresAt,
      };
      storeSession(session);
      publish(session);
      return session;
    },
  });
}

// The server cannot revoke a token (openapi: no session is stored), so signing
// out means forgetting the token here and clearing whatever it has fetched.
export function logout(queryClient?: { clear: () => void }): void {
  dropStoredSession();
  publish(null);
  queryClient?.clear();
}

// A 401 from a data route means the token is dead (expired, or the account is
// gone); forget the session so guards and headers stop using it.
export function expireSession(): void {
  dropStoredSession();
  publish(null);
}
