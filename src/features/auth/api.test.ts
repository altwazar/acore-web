import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import authToken from '../../test/fixtures/auth-token.json';
import problem401 from '../../test/fixtures/problem-401.json';
import problem403 from '../../test/fixtures/problem-403.json';
import problem429 from '../../test/fixtures/problem-429.json';
import { server } from '../../test/server';
import { ApiError } from '../../shared/api/problem';
import { fetchToken } from './api';

const TOKEN_PATH = '/api/v1/auth/token';

describe('fetchToken', () => {
  it('posts the pair as JSON and unwraps the token card', async () => {
    let seen: { contentType: string | null; body: unknown } | undefined;
    server.use(
      http.post(TOKEN_PATH, async ({ request }) => {
        seen = {
          contentType: request.headers.get('content-type'),
          body: await request.json(),
        };
        return HttpResponse.json(authToken);
      }),
    );
    const card = await fetchToken('TESTUSER', 'passuser');
    expect(seen).toEqual({
      contentType: 'application/json',
      body: { username: 'TESTUSER', password: 'passuser' },
    });
    expect(card.account.username).toBe('TESTUSER');
    expect(card.token).toBe(authToken.data.token);
  });

  it('maps a wrong pair to ApiError 401 (the server does not split name from password)', async () => {
    server.use(
      http.post(TOKEN_PATH, () =>
        HttpResponse.json(problem401, {
          status: 401,
          headers: { 'content-type': 'application/problem+json' },
        }),
      ),
    );
    const err = await fetchToken('TESTUSER', 'wrongpass').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(401);
  });

  it('maps a locked, banned or bot account to ApiError 403', async () => {
    server.use(
      http.post(TOKEN_PATH, () =>
        HttpResponse.json(problem403, {
          status: 403,
          headers: { 'content-type': 'application/problem+json' },
        }),
      ),
    );
    const err = await fetchToken('TESTLOCKED', 'passlocked').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(403);
  });

  it('maps the login throttle to ApiError 429 with its Retry-After', async () => {
    server.use(
      http.post(
        TOKEN_PATH,
        () =>
          HttpResponse.json(problem429, {
            status: 429,
            headers: { 'content-type': 'application/problem+json', 'retry-after': '60' },
          }),
      ),
    );
    const err = await fetchToken('TESTUSER', 'wrongpass').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(429);
    expect((err as ApiError).retryAfterSeconds).toBe(60);
  });
});
