import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import characterEquipmentFull from '../../test/fixtures/character-equipment-full.json';
import { server } from '../../test/server';
import { createTestQueryClient } from '../../app-providers';
import { LocaleProvider } from '../../shared/i18n';
import { characterEquipmentOptions, useCharacterEquipment } from './use-equipment';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
    </LocaleProvider>
  );
}

describe('useCharacterEquipment', () => {
  it('asks for the gear by the name in the path and the locale of the page', async () => {
    let url: URL | undefined;
    server.use(
      http.get('/api/v1/characters/by-name/:name/equipment', ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json(characterEquipmentFull);
      }),
    );
    const { result } = renderHook(() => useCharacterEquipment('Merinna'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(url?.pathname).toBe('/api/v1/characters/by-name/Merinna/equipment');
    expect(url?.searchParams.get('locale')).toBe('enUS');
    // The hook hands the page the payload, not the {"data","meta"} envelope.
    expect(result.current.data?.characterName).toBe('Merinna');
    expect(result.current.data?.items).toHaveLength(18);
  });

  it('keys the cache by the locale, because the names of the items are localized', () => {
    // The card leaves the locale out of its key — this answer must not: ruRU reads
    // another body from the same route.
    expect(characterEquipmentOptions('Merinna', 'enUS').queryKey).toEqual([
      'character-equipment',
      'Merinna',
      'enUS',
    ]);
    expect(characterEquipmentOptions('Merinna', 'ruRU').queryKey).toEqual([
      'character-equipment',
      'Merinna',
      'ruRU',
    ]);
  });

  it('waits for the caller to open the tab', async () => {
    let calls = 0;
    server.use(
      http.get('/api/v1/characters/by-name/:name/equipment', () => {
        calls += 1;
        return HttpResponse.json(characterEquipmentFull);
      }),
    );
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => useCharacterEquipment('Merinna', { enabled }),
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
      http.get('/api/v1/characters/by-name/:name/equipment', ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json(characterEquipmentFull);
      }),
    );
    renderHook(() => useCharacterEquipment('Ke les'), { wrapper });
    await waitFor(() => expect(path).toBeDefined());
    expect(path).toBe('/api/v1/characters/by-name/Ke%20les/equipment');
  });
});
