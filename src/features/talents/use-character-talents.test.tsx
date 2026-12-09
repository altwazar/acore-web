import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import characterTalentsKeles from '../../test/fixtures/character-talents-keles.json';
import { server } from '../../test/server';
import { createTestQueryClient } from '../../app-providers';
import { characterTalentsOptions, useCharacterTalents } from './use-character-talents';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
  );
}

describe('useCharacterTalents', () => {
  it('asks for the builds by the name in the path', async () => {
    let url: URL | undefined;
    server.use(
      http.get('/api/v1/characters/by-name/:name/talents', ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json(characterTalentsKeles);
      }),
    );
    const { result } = renderHook(() => useCharacterTalents('Keles'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(url?.pathname).toBe('/api/v1/characters/by-name/Keles/talents');
    // The answer is not localized — like the card, no locale travels with it.
    expect(url?.searchParams.get('locale')).toBeNull();
    expect(result.current.data?.characterName).toBe('Keles');
    expect(result.current.data?.specs).toHaveLength(2);
  });

  it('keys the cache by the name alone', () => {
    expect(characterTalentsOptions('Keles').queryKey).toEqual(['character-talents', 'Keles']);
  });

  it('waits for the caller to open the tab', async () => {
    let calls = 0;
    server.use(
      http.get('/api/v1/characters/by-name/:name/talents', () => {
        calls += 1;
        return HttpResponse.json(characterTalentsKeles);
      }),
    );
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => useCharacterTalents('Keles', { enabled }),
      { initialProps: { enabled: false }, wrapper },
    );
    expect(result.current.fetchStatus).toBe('idle');
    expect(calls).toBe(0);
    rerender({ enabled: true });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(calls).toBe(1);
  });

  it('escapes the name it was given, whatever the URL held', async () => {
    let path: string | undefined;
    server.use(
      http.get('/api/v1/characters/by-name/:name/talents', ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json(characterTalentsKeles);
      }),
    );
    renderHook(() => useCharacterTalents('Ke les'), { wrapper });
    await waitFor(() => expect(path).toBeDefined());
    expect(path).toBe('/api/v1/characters/by-name/Ke%20les/talents');
  });
});
