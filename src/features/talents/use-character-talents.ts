import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchCharacterTalents } from './api';

// What one character learned in each build. The locale is absent from the key
// on purpose — this answer is not localized, like the card's.
export function characterTalentsOptions(name: string) {
  return queryOptions({
    queryKey: ['character-talents', name] as const,
    queryFn: ({ signal }) => fetchCharacterTalents(name, signal),
    // The same freshness as the card and the gear: the build changes while
    // somebody plays.
    staleTime: 30_000,
  });
}

/**
 * Learned talents of the character behind the route. The caller decides when it
 * is worth asking: the tab opens lazily, so an untouched card does not pay for
 * the request. A name the API cannot answer never reaches this hook — the page
 * shows tabs (and therefore the tab) only when the card itself loaded.
 */
export function useCharacterTalents(name: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    ...characterTalentsOptions(name),
    ...(options.enabled === undefined ? {} : { enabled: options.enabled }),
  });
}
