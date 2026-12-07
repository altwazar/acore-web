import { queryOptions, useQuery } from '@tanstack/react-query';
import { fetchCharacterCard } from './api';

// The card of one character, keyed by the name as it was typed: the server
// matches the name case-insensitively, so /characters/keles and /characters/Keles
// share one entry per spelling rather than refetching for another spelling. The
// locale is deliberately absent from the key — the answer of this endpoint is not
// localized, unlike the list.
export function characterCardOptions(name: string) {
  return queryOptions({
    queryKey: ['character-card', name] as const,
    queryFn: ({ signal }) => fetchCharacterCard(name, signal),
    staleTime: 30_000,
  });
}

export function useCharacterCard(name: string) {
  return useQuery(characterCardOptions(name));
}
