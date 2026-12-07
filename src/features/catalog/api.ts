import { apiGet } from '../../shared/api/client';
import { RaceListSchema, SimpleListSchema, type RaceList, type SimpleList } from './dto';

// Catalog references are static dictionaries of the API (no pagination).
export function fetchRaces(locale: string, signal?: AbortSignal): Promise<RaceList> {
  return apiGet(`/api/v1/catalog/races?locale=${locale}`, RaceListSchema, { signal });
}

export function fetchClasses(locale: string, signal?: AbortSignal): Promise<SimpleList> {
  return apiGet(`/api/v1/catalog/classes?locale=${locale}`, SimpleListSchema, { signal });
}

export function fetchGenders(locale: string, signal?: AbortSignal): Promise<SimpleList> {
  return apiGet(`/api/v1/catalog/genders?locale=${locale}`, SimpleListSchema, { signal });
}
