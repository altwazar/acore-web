import { queryOptions, useQuery } from '@tanstack/react-query';
import { useLocale } from '../../shared/i18n';
import { fetchTalentTrees } from './api';

// The reference reads the dbc tables on every request (the contract says so,
// like the guild directory), so it is cached for minutes rather than forever,
// and the panel treats it as an enhancement: a failed request leaves the card's
// summary table on the screen instead of an empty talent tab.
const TREES_STALE_TIME_MS = 5 * 60_000;

export function talentTreesOptions(classId: number | undefined, locale: string) {
  return queryOptions({
    queryKey: ['catalog', 'talent-trees', classId ?? null, locale] as const,
    queryFn: ({ signal }) => fetchTalentTrees(classId as number, locale, signal),
    // Without a class there is nothing to ask: the card has not loaded yet.
    enabled: classId !== undefined,
    staleTime: TREES_STALE_TIME_MS,
  });
}

/**
 * The class' three trees. `enabled` lets the card ask only while the talents
 * tab is open, mirroring the gear tab; a missing class keeps the query idle.
 */
export function useTalentTrees(classId: number | undefined, options: { enabled?: boolean } = {}) {
  const { locale } = useLocale();
  const enabled = classId !== undefined && (options.enabled ?? true);
  return useQuery({
    ...talentTreesOptions(classId, locale),
    enabled,
  });
}
