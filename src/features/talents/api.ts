import { apiRequest } from '../../shared/api/client';
import { authHeaders } from '../auth/model';
import {
  CharacterTalentsResponseSchema,
  TalentTreeCatalogResponseSchema,
  type CharacterTalents,
  type TalentTreeCatalog,
} from './dto';

// What one character learned, looked up by the full name exactly like the card
// and the gear: case-insensitive on the server, the name goes into the path
// escaped (a name is letters only, but the route accepts what the user typed
// before validating it).
//
// No ?locale= here: like the card, this answer is not localized — the contract
// echoes the locale but says the talent texts are enUS-only on this server.
export function characterTalentsUrl(name: string): string {
  return `/api/v1/characters/by-name/${encodeURIComponent(name)}/talents`;
}

export async function fetchCharacterTalents(
  name: string,
  signal?: AbortSignal,
): Promise<CharacterTalents> {
  const response = await apiRequest(characterTalentsUrl(name), CharacterTalentsResponseSchema, {
    signal,
    headers: authHeaders(),
  });
  return response.data;
}

// The reference of the class: full trees with positions, prerequisites and rank
// texts. The route is public, but the token rides on every request (authHeaders)
// — one rule for all calls is simpler than deciding per route.
//
// Only the class is asked: three trees, at most ~90 nodes. Without the filter
// the contract sends all thirty trees (~300 KB) and the page would show one class.
export function talentTreesUrl(classId: number, locale: string): string {
  const params = new URLSearchParams({ class: String(classId), locale });
  return `/api/v1/catalog/talent-trees?${params.toString()}`;
}

export async function fetchTalentTrees(
  classId: number,
  locale: string,
  signal?: AbortSignal,
): Promise<TalentTreeCatalog[]> {
  const response = await apiRequest(talentTreesUrl(classId, locale), TalentTreeCatalogResponseSchema, {
    signal,
    headers: authHeaders(),
  });
  return response.data;
}
