import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import authToken from '../../../test/fixtures/auth-token.json';
import charactersAll from '../../../test/fixtures/characters-all.json';
import problem401 from '../../../test/fixtures/problem-401.json';
import problem403 from '../../../test/fixtures/problem-403.json';
import problem429 from '../../../test/fixtures/problem-429.json';
import { renderWithRouter } from '../../../test/render-with-router';
import { server } from '../../../test/server';
import { readStoredSession } from '../model';
import { currentSession } from '../use-auth';
import { LoginPage } from './LoginPage';

const TOKEN_PATH = '/api/v1/auth/token';

// The captured fixture expires with the real clock; the success path lands on
// a guarded route, so the stub issues the card with an expiry far in the
// future — the guard has to let the navigation through whenever the test runs.
function liveToken() {
  return {
    data: { ...authToken.data, expiresAt: '2099-01-01T00:00:00Z' },
  };
}

function refusal(body: Record<string, unknown>, status: number, headers: Record<string, string> = {}) {
  server.use(
    http.post(TOKEN_PATH, () =>
      HttpResponse.json(body, {
        status,
        headers: { 'content-type': 'application/problem+json', ...headers },
      }),
    ),
  );
}

async function submit(username: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Account'), username);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

// The memory router's location is not part of the DOM, so a navigation can
// only be awaited by polling it.
async function waitForLocation(
  router: { state: { location: { pathname: string; href: string } } },
  settled: (pathname: string, href: string) => boolean,
) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const { pathname, href } = router.state.location;
    if (settled(pathname, href)) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  expect(router.state.location.href).toBe('the navigation never happened');
}

describe('LoginPage', () => {
  it('answers empty fields itself, without calling the API', async () => {
    const called = vi.fn();
    server.use(http.post(TOKEN_PATH, () => (called(), HttpResponse.json(authToken))));
    const user = userEvent.setup();
    renderWithRouter(<LoginPage />);

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByText(/account name, up to 32 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/enter the password/i)).toBeInTheDocument();
    expect(called).not.toHaveBeenCalled();
  });

  it('labels a wrong pair as invalid credentials', async () => {
    refusal(problem401, 401);
    renderWithRouter(<LoginPage />);

    await submit('TESTUSER', 'wrongpass');
    await screen.findByText('Wrong account name or password');
    expect(currentSession()).toBeNull();
  });

  it('labels a locked account with our own text, not the API detail', async () => {
    refusal(problem403, 403);
    renderWithRouter(<LoginPage />);

    await submit('TESTLOCKED', 'passlocked');
    await screen.findByText(/locked, banned or a bot/i);
  });

  it('says how long to wait on 429, from Retry-After', async () => {
    refusal(problem429, 429, { 'retry-after': '60' });
    renderWithRouter(<LoginPage />);

    await submit('TESTUSER', 'wrongpass');
    await screen.findByText('Too many sign-in attempts, try again in 60 s');
  });

  it('signs in and lands on the list, storing the session', async () => {
    server.use(
      http.post(TOKEN_PATH, () => HttpResponse.json(liveToken())),
      http.get('/api/v1/characters', () => HttpResponse.json(charactersAll)),
    );
    const { router } = renderWithRouter(<LoginPage />);

    await submit('TESTUSER', 'passuser');
    await waitForLocation(router, (pathname) => pathname === '/characters');

    expect(currentSession()?.username).toBe('TESTUSER');
    expect(readStoredSession()).toEqual(currentSession());
  });

  it('returns to next after a successful login', async () => {
    server.use(
      http.post(TOKEN_PATH, () => HttpResponse.json(liveToken())),
      http.get('/api/v1/characters', () => HttpResponse.json(charactersAll)),
    );
    const { router } = renderWithRouter(<LoginPage next="/characters?sort=level" />);

    await submit('TESTUSER', 'passuser');
    await waitForLocation(
      router,
      (pathname, href) => pathname === '/characters' && href.includes('sort=level'),
    );
  });
});
