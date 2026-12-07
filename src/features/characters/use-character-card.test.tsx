import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import characterFull from '../../test/fixtures/character-full.json';
import problem404 from '../../test/fixtures/problem-404.json';
import { server } from '../../test/server';
import { createTestQueryClient } from '../../app-providers';
import { ApiError } from '../../shared/api/problem';
import { LocaleProvider } from '../../shared/i18n';
import { characterCardOptions, useCharacterCard } from './use-character-card';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
    </LocaleProvider>
  );
}

describe('useCharacterCard', () => {
  it('loads the card by the full name', async () => {
    let requestedPath: string | undefined;
    server.use(
      http.get('/api/v1/characters/by-name/:name', ({ params }) => {
        requestedPath = String(params.name);
        return HttpResponse.json(characterFull);
      }),
    );
    const { result } = renderHook(() => useCharacterCard('Tatasia'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(requestedPath).toBe('Tatasia');
    // The hook hands the page the card itself, not the {"data"} envelope.
    expect(result.current.data?.name).toBe('Tatasia');
    expect(result.current.data?.guild?.rankName).toBe('Veteran');
  });

  it('surfaces an unknown name as an ApiError the page can read as 404', async () => {
    server.use(
      http.get(
        '/api/v1/characters/by-name/:name',
        () =>
          HttpResponse.json(problem404, {
            status: 404,
            headers: { 'content-type': 'application/problem+json' },
          }),
      ),
    );
    const { result } = renderHook(() => useCharacterCard('Nosuchchar'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ApiError);
    expect((result.current.error as ApiError).status).toBe(404);
  });

  it('keys the cache by the name alone, because the answer is not localized', () => {
    expect(characterCardOptions('Tatasia').queryKey).toEqual(['character-card', 'Tatasia']);
  });
});
