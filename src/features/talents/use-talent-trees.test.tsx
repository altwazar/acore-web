import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import talentTreesPaladin from '../../test/fixtures/talent-trees-paladin.json';
import { server } from '../../test/server';
import { createTestQueryClient } from '../../app-providers';
import { LocaleProvider } from '../../shared/i18n';
import { talentTreesOptions, useTalentTrees } from './use-talent-trees';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
    </LocaleProvider>
  );
}

describe('useTalentTrees', () => {
  it('asks the public reference for one class, with the locale of the page', async () => {
    let url: URL | undefined;
    server.use(
      http.get('/api/v1/catalog/talent-trees', ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json(talentTreesPaladin);
      }),
    );
    const { result } = renderHook(() => useTalentTrees(2), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // Only the class' three trees — never the ~300 KB of every class.
    expect(url?.searchParams.get('class')).toBe('2');
    expect(url?.searchParams.get('locale')).toBe('enUS');
    expect(result.current.data?.map((tree) => tree.name)).toEqual([
      'Holy',
      'Protection',
      'Retribution',
    ]);
  });

  it('keys the cache by class and locale', () => {
    expect(talentTreesOptions(2, 'enUS').queryKey).toEqual(['catalog', 'talent-trees', 2, 'enUS']);
    expect(talentTreesOptions(2, 'ruRU').queryKey).toEqual(['catalog', 'talent-trees', 2, 'ruRU']);
  });

  it('never asks before the card has named a class', () => {
    let calls = 0;
    server.use(
      http.get('/api/v1/catalog/talent-trees', () => {
        calls += 1;
        return HttpResponse.json(talentTreesPaladin);
      }),
    );
    const { result } = renderHook(() => useTalentTrees(undefined), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(calls).toBe(0);
  });

  it('waits for the caller to open the tab', async () => {
    let calls = 0;
    server.use(
      http.get('/api/v1/catalog/talent-trees', () => {
        calls += 1;
        return HttpResponse.json(talentTreesPaladin);
      }),
    );
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => useTalentTrees(2, { enabled }),
      { initialProps: { enabled: false }, wrapper },
    );
    expect(result.current.fetchStatus).toBe('idle');
    expect(calls).toBe(0);
    rerender({ enabled: true });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(calls).toBe(1);
  });
});
