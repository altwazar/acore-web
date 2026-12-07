import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CharacterListSchema } from '../../features/characters/dto';
import charactersAll from '../../test/fixtures/characters-all.json';
import charactersEmpty from '../../test/fixtures/characters-empty.json';
import problem400 from '../../test/fixtures/problem-400.json';
import { server } from '../../test/server';
import { apiGet, TransportError } from './client';
import { ApiError } from './problem';

const CHARACTERS = '/api/v1/characters';

describe('apiGet', () => {
  it('unwraps a successful envelope and validates it against the schema', async () => {
    server.use(http.get(CHARACTERS, () => HttpResponse.json(charactersAll)));
    const list = await apiGet(CHARACTERS, CharacterListSchema);
    expect(list.meta).toEqual({
      page: 1,
      perPage: 100,
      total: 51,
      locale: 'enUS',
      sort: 'id',
      order: 'asc',
    });
    expect(list.data).toHaveLength(51);
    expect(list.data[0]?.name).toBe('Tatasia');
  });

  it('parses an empty filtered list', async () => {
    server.use(http.get(CHARACTERS, () => HttpResponse.json(charactersEmpty)));
    const list = await apiGet(CHARACTERS, CharacterListSchema);
    expect(list.data).toEqual([]);
    expect(list.meta.total).toBe(0);
  });

  it('maps a problem+json failure to ApiError with its detail as message', async () => {
    server.use(
      http.get(
        CHARACTERS,
        () =>
          HttpResponse.json(problem400, {
            status: 400,
            headers: { 'content-type': 'application/problem+json' },
          }),
      ),
    );
    await expect(apiGet(CHARACTERS, CharacterListSchema)).rejects.toSatisfy((err: unknown) => {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.status).toBe(400);
      expect(apiErr.problem.title).toBe('Bad Request');
      expect(apiErr.message).toBe(problem400.detail);
      return true;
    });
  });

  it('synthesizes a problem document when the failure body is not RFC 9457', async () => {
    server.use(
      http.get(
        CHARACTERS,
        () =>
          new HttpResponse('<html>gateway error</html>', {
            status: 502,
            headers: { 'content-type': 'text/html' },
          }),
      ),
    );
    const err = await apiGet(CHARACTERS, CharacterListSchema).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    const apiErr = err as ApiError;
    expect(apiErr.status).toBe(502);
    expect(apiErr.problem).toEqual({ type: 'about:blank', title: 'Bad Gateway', status: 502 });
  });

  it('wraps a failed transport into TransportError', async () => {
    server.use(http.get(CHARACTERS, () => HttpResponse.error()));
    await expect(apiGet(CHARACTERS, CharacterListSchema)).rejects.toBeInstanceOf(TransportError);
  });

  it('surfaces contract drift as a ZodError', async () => {
    server.use(http.get(CHARACTERS, () => HttpResponse.json({ data: [], meta: { page: 1 } })));
    await expect(apiGet(CHARACTERS, CharacterListSchema)).rejects.toBeInstanceOf(z.ZodError);
  });

  it('re-throws AbortError untouched when the caller aborts', async () => {
    server.use(http.get(CHARACTERS, () => HttpResponse.json(charactersAll)));
    const controller = new AbortController();
    controller.abort();
    await expect(apiGet(CHARACTERS, CharacterListSchema, { signal: controller.signal })).rejects.toSatisfy(
      (err: unknown) => err instanceof Error && err.name === 'AbortError',
    );
  });
});
