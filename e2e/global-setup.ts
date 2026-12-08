import { mkdir, writeFile } from 'node:fs/promises';
import { request } from '@playwright/test';

// acore-api now requires a Bearer token, so the specs start signed in. Log in
// once here with the seed account (TESTUSER/passuser, ../acore-api
// testdata/seed/15-account-auth.sql) and hand the session to every test
// through the storage state. The login route is throttled — 10 attempts a
// minute per username and per address — so a per-test UI login would hit it;
// e2e/auth.spec.ts is the only spec that signs in through the form.
//
// Prerequisite (same as before): `make run` in ../acore-api with the seeded
// testdb. The API is asked directly, without waiting for the vite server.

const API = 'http://127.0.0.1:8090';
const APP_ORIGIN = 'http://127.0.0.1:5173';
const STORAGE_STATE = '.auth/storageState.json';

export default async function globalSetup(): Promise<void> {
  const context = await request.newContext();
  const res = await context.post(`${API}/api/v1/auth/token`, {
    data: { username: 'TESTUSER', password: 'passuser' },
  });
  if (!res.ok()) {
    throw new Error(
      `e2e: sign-in for TESTUSER failed with ${res.status()} — is acore-api running with auth enabled? ${await res.text()}`,
    );
  }
  const { data } = (await res.json()) as {
    data: { token: string; expiresAt: string; account: { username: string } };
  };
  const session = {
    token: data.token,
    username: data.account.username,
    expiresAt: data.expiresAt,
  };
  await mkdir('.auth', { recursive: true });
  await writeFile(
    STORAGE_STATE,
    JSON.stringify({
      cookies: [],
      origins: [
        {
          origin: APP_ORIGIN,
          localStorage: [{ name: 'acore-web.auth', value: JSON.stringify(session) }],
        },
      ],
    }),
  );
}
