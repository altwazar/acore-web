import { queryOptions, useQuery } from '@tanstack/react-query';
import { useLocale } from '../../shared/i18n';
import { fetchCharacterEquipment } from './api';

// The gear of one character. The locale is in the key because it is in the
// request: item names are the localized half of the answer, so ruRU must not
// reuse the enUS body (unlike the card, which is not localized at all).
export function characterEquipmentOptions(name: string, locale: string) {
  return queryOptions({
    queryKey: ['character-equipment', name, locale] as const,
    queryFn: ({ signal }) => fetchCharacterEquipment(name, locale, signal),
    // The same freshness as the card: gear changes while somebody plays.
    staleTime: 30_000,
  });
}

/**
 * Gear of the character behind the route. The caller decides when it is worth
 * asking: the tab opens lazily, so an untouched card does not pay for a second
 * request. A name the API cannot answer never reaches this hook — the page shows
 * tabs (and therefore the tab) only when the card itself loaded.
 */
export function useCharacterEquipment(name: string, options: { enabled?: boolean } = {}) {
  const { locale } = useLocale();
  return useQuery({
    ...characterEquipmentOptions(name, locale),
    ...(options.enabled === undefined ? {} : { enabled: options.enabled }),
  });
}
