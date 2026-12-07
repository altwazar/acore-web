import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import charactersAll from '../../test/fixtures/characters-all.json';
import charactersSearch from '../../test/fixtures/characters-search.json';
import problem400 from '../../test/fixtures/problem-400.json';
import { server } from '../../test/server';
import { createTestQueryClient } from '../../app-providers';
import { ApiError } from '../../shared/api/problem';
import { LocaleProvider } from '../../shared/i18n';
import { characterListSearchSchema } from './model';
import { useCharacterList } from './use-character-list';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
    </LocaleProvider>
  );
}

describe('useCharacterList', () => {
  it('loads the list with defaults', async () => {
    server.use(http.get('/api/v1/characters', () => HttpResponse.json(charactersAll)));
    const { result } = renderHook(() => useCharacterList(characterListSearchSchema.parse({})), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.meta.total).toBe(58);
    expect(result.current.data?.data).toHaveLength(58);
  });

  it('requests exactly the URL derived from the search params', async () => {
    let requestedUrl: URL | undefined;
    server.use(
      http.get('/api/v1/characters', ({ request }) => {
        requestedUrl = new URL(request.url);
        return HttpResponse.json(charactersSearch);
      }),
    );
    const search = characterListSearchSchema.parse({ name: 'adnin', sort: 'level', order: 'desc' });
    const { result } = renderHook(() => useCharacterList(search), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(requestedUrl?.search).toBe('?sort=level&order=desc&name=adnin&locale=enUS');
    expect(result.current.data?.data[0]?.name).toBe('Adnin');
  });

  it('surfaces API failures as ApiError', async () => {
    server.use(
      http.get(
        '/api/v1/characters',
        () =>
          HttpResponse.json(problem400, {
            status: 400,
            headers: { 'content-type': 'application/problem+json' },
          }),
      ),
    );
    const search = characterListSearchSchema.parse({ race: 99999 });
    const { result } = renderHook(() => useCharacterList(search), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(ApiError);
  });

  it('refetches when the search params change', async () => {
    const requests: string[] = [];
    server.use(
      http.get('/api/v1/characters', ({ request }) => {
        requests.push(new URL(request.url).search);
        return HttpResponse.json(charactersAll);
      }),
    );
    const { result, rerender } = renderHook(
      ({ page }: { page: number }) =>
        useCharacterList(characterListSearchSchema.parse({ page })),
      { wrapper, initialProps: { page: 1 } },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    rerender({ page: 2 });
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1]).toContain('page=2');
  });
});
