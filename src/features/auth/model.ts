import { z } from 'zod';

// The sign-in state of the app. The API issues a short-lived HS256 JWT (the
// default TTL is one hour) with neither refresh nor revocation, so the session
// stores the `expiresAt` the login reported and the frontend treats a session
// as dead shortly before that moment rather than racing the server's 401.

export const SessionSchema = z.object({
  token: z.string().min(1),
  // account.username from the login answer: the header shows the name without
  // calling /auth/me.
  username: z.string().min(1),
  expiresAt: z.string(),
});
export type Session = z.infer<typeof SessionSchema>;

const STORAGE_KEY = 'acore-web.auth';

// A session counts as expired this many ms before its real end, so a request
// in flight is not overtaken by server-side expiry.
export const EXPIRY_SKEW_MS = 15_000;

// Garbage in storage is "signed out", not an error — the same rule the URL
// search params follow. A missing or unreadable storage is signed out too.
export function readStoredSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const parsed = SessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function storeSession(session: Session): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Storage may be unavailable (private mode); the tab still holds the
    // session in its in-memory copy (use-auth.ts).
  }
}

export function dropStoredSession(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Unreadable storage holds nothing to drop.
  }
}

// A session can sign requests while its JWT is alive (skew included).
export function sessionIsLive(session: Session | null, nowMs: number = Date.now()): boolean {
  if (session === null) return false;
  return new Date(session.expiresAt).getTime() - nowMs > EXPIRY_SKEW_MS;
}

// The request header the session carries, empty when there is none. The catalog
// routes are public, but sending the token there is harmless, so every call
// gets it.
export function authHeaders(): Record<string, string> {
  const session = readStoredSession();
  return session === null ? {} : { authorization: `Bearer ${session.token}` };
}

// The sign-in form. It mirrors LoginRequest of the contract: the name is at
// most 32 characters (account.username), and the server lowercases both halves
// of the SRP6 hash, so the input is taken as typed. An empty field never
// reaches the API — the form answers itself, as an invalid character name does
// on the card.
export const loginFormSchema = z.object({
  username: z.string().min(1).max(32),
  password: z.string().min(1),
});
export type LoginForm = z.infer<typeof loginFormSchema>;

// ?next= on the login page: the protected address the guard bounced the user
// from. Only a path of this app is accepted — a protocol-relative or absolute
// URL in the address bar falls to the default (no redirect), like any other
// garbage in the URL.
export const loginSearchSchema = z.object({
  next: z
    .string()
    .refine((path) => path.startsWith('/') && !path.startsWith('//'))
    .optional()
    .catch(undefined),
});
export type LoginSearch = z.infer<typeof loginSearchSchema>;
