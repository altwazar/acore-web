import { apiRequest } from '../../shared/api/client';
import { authHeaders } from '../auth/model';
import { searchToApiParams, type CharacterListSearch } from './model';
import {
  CharacterDetailResponseSchema,
  CharacterListSchema,
  type CharacterDetail,
  type CharacterList,
} from './dto';

export function charactersListUrl(search: CharacterListSearch, locale: string): string {
  const params = searchToApiParams(search, locale);
  return `/api/v1/characters?${params.toString()}`;
}

export function fetchCharacterList(
  search: CharacterListSearch,
  locale: string,
  signal?: AbortSignal,
): Promise<CharacterList> {
  return apiRequest(charactersListUrl(search, locale), CharacterListSchema, {
    signal,
    headers: authHeaders(),
  });
}

// The card is looked up by the full name, case-insensitively on the server. The
// name goes into the path, so it is escaped — a name is letters only, but the
// route accepts what the user typed before validating it.
export function characterByNameUrl(name: string): string {
  return `/api/v1/characters/by-name/${encodeURIComponent(name)}`;
}

// No ?locale= here: the card is not localized (its race/class/rank names come
// from the dictionaries of the game tables), so the same answer serves every
// locale and the query key of the hook leaves the locale out.
export async function fetchCharacterCard(
  name: string,
  signal?: AbortSignal,
): Promise<CharacterDetail> {
  const response = await apiRequest(characterByNameUrl(name), CharacterDetailResponseSchema, {
    signal,
    headers: authHeaders(),
  });
  return response.data;
}
