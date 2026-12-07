import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useLocale } from '../../shared/i18n';
import { fetchCharacterList } from './api';
import type { CharacterListSearch } from './model';

// The one place the list model meets React: URL search params in, query state
// out. keepPreviousData keeps the old table visible while a new page/filter is
// in flight, so sorting/paging does not flash empty states.
export function useCharacterList(search: CharacterListSearch) {
  const { locale } = useLocale();
  return useQuery({
    queryKey: ['characters', search, locale] as const,
    queryFn: ({ signal }) => fetchCharacterList(search, locale, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
