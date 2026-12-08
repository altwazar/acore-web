import { expect, test } from '@playwright/test';

// The sign-in against the live backend, with the seed pair TESTUSER/passuser.
// These specs start SIGNED OUT (storageState cleared) — unlike the rest of the
// suite, which receives the session of global-setup.ts. The login route
// throttles to 10 attempts a minute per username and per address, so this
// file stays at three real attempts: two failures and one success.

test.use({ storageState: { cookies: [], origins: [] } });

async function openLoginForm(page: import('@playwright/test').Page, from = '/characters') {
  await page.goto(from);
  // The guard answers before the API does: the address goes to ?next=.
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
}

async function signIn(page: import('@playwright/test').Page, password: string) {
  await page.getByLabel('Account').fill('TESTUSER');
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('a signed-out visitor is bounced to the login page, keeping the address', async ({ page }) => {
  await page.goto('/characters?sort=level&order=desc');
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  // The app shows nothing else: no table, no account block.
  await expect(page.getByRole('table')).toHaveCount(0);
});

test('a wrong pair is labeled, and the session stays absent', async ({ page }) => {
  await openLoginForm(page);
  await signIn(page, 'wrongpass');

  await expect(page.getByText('Wrong account name or password')).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
  expect(await page.evaluate(() => localStorage.getItem('acore-web.auth'))).toBeNull();
});

test('signing in returns to the requested address; signing out returns to the login', async ({
  page,
}) => {
  await openLoginForm(page, '/characters?sort=level&order=desc');
  await signIn(page, 'passuser');

  // Back on the deep link with its sort state, signed in under the seed name.
  await expect(page).toHaveURL(/\/characters\?sort=level&order=desc$/);
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.getByText('58 found')).toBeVisible();
  await expect(page.getByTitle('Signed in as TESTUSER')).toBeVisible();

  // Sign-out forgets the token locally — the server has no revocation — and
  // the protected pages are off limits again.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('acore-web.auth'))).toBeNull();

  await page.goto('/characters');
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
});

test('a session past its expiry counts as signed out', async ({ page }) => {
  // The JWT's own expiry is the only end of its life; the frontend knows it
  // from the login answer and stores it with the token.
  await page.addInitScript(() => {
    const expired = {
      token: 'expired',
      username: 'TESTUSER',
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    };
    localStorage.setItem('acore-web.auth', JSON.stringify(expired));
  });

  await page.goto('/characters');
  await expect(page).toHaveURL(/\/login\?next=/);
});
