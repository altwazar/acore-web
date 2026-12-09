import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import catalogClasses from '../../test/fixtures/catalog-classes.json';
import catalogEquipmentSlots from '../../test/fixtures/catalog-equipment-slots.json';
import catalogGenders from '../../test/fixtures/catalog-genders.json';
import catalogRaces from '../../test/fixtures/catalog-races.json';
import { createTestQueryClient } from '../../app-providers';
import { LocaleProvider } from '../../shared/i18n';
import { server } from '../../test/server';
import { useClasses, useEquipmentSlots, useGenders, useRaces } from './use-catalog';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider>
      <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>
    </LocaleProvider>
  );
}

describe('catalog hooks', () => {
  it('useRaces loads the playable race dictionary', async () => {
    server.use(http.get('/api/v1/catalog/races', () => HttpResponse.json(catalogRaces)));
    const { result } = renderHook(() => useRaces(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data).toHaveLength(10);
    expect(result.current.data?.data.map((r) => r.code)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 10, 11,
    ]);
  });

  it('useClasses loads the class dictionary', async () => {
    server.use(http.get('/api/v1/catalog/classes', () => HttpResponse.json(catalogClasses)));
    const { result } = renderHook(() => useClasses(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data).toHaveLength(10);
    expect(result.current.data?.data.map((c) => c.code)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 11,
    ]);
  });

  it('useGenders loads the gender dictionary', async () => {
    server.use(http.get('/api/v1/catalog/genders', () => HttpResponse.json(catalogGenders)));
    const { result } = renderHook(() => useGenders(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // Unlike races and classes, gender codes start at 0.
    expect(result.current.data?.data.map((g) => g.code)).toEqual([0, 1]);
  });

  it('useEquipmentSlots waits until the caller opens the gear it labels', async () => {
    let calls = 0;
    server.use(
      http.get('/api/v1/catalog/equipment-slots', () => {
        calls += 1;
        return HttpResponse.json(catalogEquipmentSlots);
      }),
    );
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) => useEquipmentSlots({ enabled }),
      { initialProps: { enabled: false }, wrapper },
    );
    // A card read in the overview never asks for the dictionary.
    expect(result.current.isPending).toBe(true);
    expect(result.current.fetchStatus).toBe('idle');
    expect(calls).toBe(0);
    rerender({ enabled: true });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(calls).toBe(1);
    expect(result.current.data?.data).toHaveLength(20);
  });

  it('shares one request between components (query cache)', async () => {
    let calls = 0;
    server.use(
      http.get('/api/v1/catalog/races', () => {
        calls += 1;
        return HttpResponse.json(catalogRaces);
      }),
    );
    const client = createTestQueryClient();
    const two = renderHook(
      () => ({ a: useRaces(), b: useRaces() }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <LocaleProvider>
            <QueryClientProvider client={client}>{children}</QueryClientProvider>
          </LocaleProvider>
        ),
      },
    );
    await waitFor(() => expect(two.result.current.a.isSuccess).toBe(true));
    await waitFor(() => expect(two.result.current.b.isSuccess).toBe(true));
    expect(calls).toBe(1);
  });
});
