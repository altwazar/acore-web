import { beforeEach, describe, expect, it } from 'vitest';
import {
  EXPIRY_SKEW_MS,
  authHeaders,
  dropStoredSession,
  loginFormSchema,
  loginSearchSchema,
  readStoredSession,
  sessionIsLive,
  storeSession,
} from './model';

const SESSION = {
  token: 't0ken',
  username: 'TESTUSER',
  expiresAt: '2026-12-08T11:09:50Z',
};
const NOW = Date.parse('2026-12-08T11:00:00Z');

beforeEach(() => window.localStorage.clear());

describe('stored session', () => {
  it('round-trips through storage', () => {
    storeSession(SESSION);
    expect(readStoredSession()).toEqual(SESSION);
  });

  it('is absent on empty storage', () => {
    expect(readStoredSession()).toBeNull();
  });

  it('falls to signed-out on garbage, not to an error', () => {
    for (const junk of ['not json', '{}', 'null', '[]', JSON.stringify({ ...SESSION, token: '' })]) {
      window.localStorage.setItem('acore-web.auth', junk);
      expect(readStoredSession()).toBeNull();
    }
  });

  it('is dropped on sign-out', () => {
    storeSession(SESSION);
    dropStoredSession();
    expect(readStoredSession()).toBeNull();
  });

  it('carries the bearer token in the request headers, and nothing without a session', () => {
    expect(authHeaders()).toEqual({});
    storeSession(SESSION);
    expect(authHeaders()).toEqual({ authorization: 'Bearer t0ken' });
  });
});

describe('sessionIsLive', () => {
  it('lives while the token has real time left', () => {
    expect(sessionIsLive(SESSION, NOW)).toBe(true);
  });

  it('dies inside the skew before the real expiry', () => {
    expect(sessionIsLive({ ...SESSION, expiresAt: '2026-12-08T11:00:10Z' }, NOW)).toBe(false);
    expect(
      sessionIsLive(
        { ...SESSION, expiresAt: new Date(NOW + EXPIRY_SKEW_MS + 1).toISOString() },
        NOW,
      ),
    ).toBe(true);
  });

  it('dies after the expiry and without a session', () => {
    expect(sessionIsLive({ ...SESSION, expiresAt: '2026-12-08T10:00:00Z' }, NOW)).toBe(false);
    expect(sessionIsLive(null, NOW)).toBe(false);
  });

  it('dies on an unparsable expiry (storage written by hand)', () => {
    expect(sessionIsLive({ ...SESSION, expiresAt: 'tomorrow' }, NOW)).toBe(false);
  });
});

describe('loginFormSchema', () => {
  it('accepts a filled pair', () => {
    expect(loginFormSchema.safeParse({ username: 'TESTUSER', password: 'passuser' }).success).toBe(
      true,
    );
  });

  it('rejects an empty pair and a name longer than account.username', () => {
    expect(loginFormSchema.safeParse({ username: '', password: 'x' }).success).toBe(false);
    expect(loginFormSchema.safeParse({ username: 'u', password: '' }).success).toBe(false);
    expect(loginFormSchema.safeParse({ username: 'u'.repeat(33), password: 'x' }).success).toBe(
      false,
    );
    expect(loginFormSchema.safeParse({ username: 'u'.repeat(32), password: 'x' }).success).toBe(
      true,
    );
  });
});

describe('loginSearchSchema', () => {
  it('is empty without a next', () => {
    expect(loginSearchSchema.parse({})).toEqual({ next: undefined });
  });

  it('keeps a path of this app, with its search', () => {
    expect(loginSearchSchema.parse({ next: '/characters?sort=level' })).toEqual({
      next: '/characters?sort=level',
    });
  });

  it('drops absolute and protocol-relative URLs and non-strings', () => {
    for (const junk of ['https://evil.example/x', '//evil.example', 42, 'characters']) {
      expect(loginSearchSchema.parse({ next: junk })).toEqual({ next: undefined });
    }
  });
});
