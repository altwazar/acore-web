import { useQuery } from '@tanstack/react-query';
import { useLocale } from '../../shared/i18n';
import { fetchClasses, fetchGenders, fetchGuilds, fetchRaces } from './api';

const GUILD_STALE_TIME_MS = 5 * 60_000;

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

export function useGenders() {
  const { locale } = useLocale();
  return useQuery({
    queryKey: ['catalog', 'genders', locale] as const,
    queryFn: ({ signal }) => fetchGenders(locale, signal),
    staleTime: Infinity,
  });
}

// The guild directory is not a static dictionary: it reads the guild table on
// every request, so players can join it during a session. Cached for a few
// minutes instead of forever; the UI treats it as an optional enhancement, a
// failed request leaves the guild field as a plain search box.
export function useGuilds() {
  const { locale } = useLocale();
  return useQuery({
    queryKey: ['catalog', 'guilds', locale] as const,
    queryFn: ({ signal }) => fetchGuilds(locale, signal),
    staleTime: GUILD_STALE_TIME_MS,
  });
}
