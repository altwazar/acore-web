import { apiGet } from '../../shared/api/client';
import { searchToApiParams, type CharacterListSearch } from './model';
import { CharacterListSchema, type CharacterList } from './dto';

export function charactersListUrl(search: CharacterListSearch, locale: string): string {
  const params = searchToApiParams(search, locale);
  return `/api/v1/characters?${params.toString()}`;
}

export function fetchCharacterList(
  search: CharacterListSearch,
  locale: string,
  signal?: AbortSignal,
): Promise<CharacterList> {
  return apiGet(charactersListUrl(search, locale), CharacterListSchema, { signal });
}
