import { useQuery } from '@tanstack/react-query';
import { useLocale } from '../../shared/i18n';
import { fetchClasses, fetchRaces } from './api';

// Dictionaries never change between reloads of the app, so they are cached
// effectively forever (locale participates in the key: the trees may grow).
export function useRaces() {
  const { locale } = useLocale();
  return useQuery({
    queryKey: ['catalog', 'races', locale] as const,
    queryFn: ({ signal }) => fetchRaces(locale, signal),
    staleTime: Infinity,
  });
}

export function useClasses() {
  const { locale } = useLocale();
  return useQuery({
    queryKey: ['catalog', 'classes', locale] as const,
    queryFn: ({ signal }) => fetchClasses(locale, signal),
    staleTime: Infinity,
  });
}
