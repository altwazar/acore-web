import { apiRequest } from '../../shared/api/client';
import {
  GuildListSchema,
  RaceListSchema,
  SimpleListSchema,
  type GuildList,
  type RaceList,
  type SimpleList,
} from './dto';

// Catalog references are static dictionaries of the API (no pagination).
export function fetchRaces(locale: string, signal?: AbortSignal): Promise<RaceList> {
  return apiRequest(`/api/v1/catalog/races?locale=${locale}`, RaceListSchema, { signal });
}

export function fetchClasses(locale: string, signal?: AbortSignal): Promise<SimpleList> {
  return apiRequest(`/api/v1/catalog/classes?locale=${locale}`, SimpleListSchema, { signal });
}

export function fetchGenders(locale: string, signal?: AbortSignal): Promise<SimpleList> {
  return apiRequest(`/api/v1/catalog/genders?locale=${locale}`, SimpleListSchema, { signal });
}

// Unlike the dictionaries above this one reads the guild table, so it can fail
// with 500; the caller treats it as an optional enhancement. The response is the
// whole table (no pagination), ordered by guild.name then guildid.
export function fetchGuilds(locale: string, signal?: AbortSignal): Promise<GuildList> {
  return apiRequest(`/api/v1/catalog/guilds?locale=${locale}`, GuildListSchema, { signal });
}
