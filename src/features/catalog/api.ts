import { apiRequest } from '../../shared/api/client';
import { authHeaders } from '../auth/model';
import {
  GuildListSchema,
  RaceListSchema,
  SimpleListSchema,
  type GuildList,
  type RaceList,
  type SimpleList,
} from './dto';

// Catalog references are static dictionaries of the API (no pagination). The
// token is attached even though these routes are public — every API call
// carrying it is simpler than deciding per route.
export function fetchRaces(locale: string, signal?: AbortSignal): Promise<RaceList> {
  return apiRequest(`/api/v1/catalog/races?locale=${locale}`, RaceListSchema, {
    signal,
    headers: authHeaders(),
  });
}

export function fetchClasses(locale: string, signal?: AbortSignal): Promise<SimpleList> {
  return apiRequest(`/api/v1/catalog/classes?locale=${locale}`, SimpleListSchema, {
    signal,
    headers: authHeaders(),
  });
}

export function fetchGenders(locale: string, signal?: AbortSignal): Promise<SimpleList> {
  return apiRequest(`/api/v1/catalog/genders?locale=${locale}`, SimpleListSchema, {
    signal,
    headers: authHeaders(),
  });
}

// The twenty positions of the equipment area (codes 0..19 of character_inventory).
// The equipment answer already names the slot of every worn item; this dictionary
// is what labels the positions the character wears nothing in.
export function fetchEquipmentSlots(locale: string, signal?: AbortSignal): Promise<SimpleList> {
  return apiRequest(`/api/v1/catalog/equipment-slots?locale=${locale}`, SimpleListSchema, {
    signal,
    headers: authHeaders(),
  });
}

// Unlike the dictionaries above this one reads the guild table, so it can fail
// with 500; the caller treats it as an optional enhancement. The response is the
// whole table (no pagination), ordered by guild.name then guildid.
export function fetchGuilds(locale: string, signal?: AbortSignal): Promise<GuildList> {
  return apiRequest(`/api/v1/catalog/guilds?locale=${locale}`, GuildListSchema, {
    signal,
    headers: authHeaders(),
  });
}
