import { apiRequest } from '../../shared/api/client';
import { authHeaders } from '../auth/model';
import { EquipmentResponseSchema, type EquipmentPayload } from './dto';

// Gear of one character, looked up by the full name exactly like the card:
// case-insensitive on the server, the name goes into the path escaped (a name is
// letters only, but the route accepts what the user typed before validating it).
//
// Unlike the card, this answer is localized: item names come from
// item_template_locale, so the locale is part of the request and of the query key.
export function characterEquipmentUrl(name: string, locale: string): string {
  const params = new URLSearchParams({ locale });
  return `/api/v1/characters/by-name/${encodeURIComponent(name)}/equipment?${params.toString()}`;
}

export async function fetchCharacterEquipment(
  name: string,
  locale: string,
  signal?: AbortSignal,
): Promise<EquipmentPayload> {
  const response = await apiRequest(characterEquipmentUrl(name, locale), EquipmentResponseSchema, {
    signal,
    headers: authHeaders(),
  });
  return response.data;
}
