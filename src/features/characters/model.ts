import { z } from 'zod';

// TanStack's search parsing JSON-parses every URL value, so `?isBot=false`
// arrives as the boolean false and `?race=4` as the number 4 (a value the
// parser cannot read stays a string). The schema therefore accepts both
// shapes per key. `.optional().catch(undefined)`: garbage in a hand-edited URL
// simply drops the param, and the API/UI apply the defaults below.

// Sort allowlist from the contract (parameters.sort.enum of GET /characters).
export const SORT_FIELDS = ['id', 'name', 'level', 'gender', 'race', 'class', 'isBot', 'guildName'] as const;

export const DEFAULTS = { page: 1, perPage: 50, sort: 'id', order: 'asc', isBot: 'all' } as const;

// URL/transform helpers: transform runs before refinements, and a ZodPipe has
// no string refinements after a transform in zod v4, so trimming and
// empty-to-undefined live inside the transform.
function textParam(v: unknown): string | undefined {
  if (typeof v !== 'string' && typeof v !== 'number') return undefined;
  const s = String(v).trim();
  return s === '' ? undefined : s;
}

// Contract enum [0, 1]: 0 is a legitimate value, so "unset" must stay undefined
// — coercion alone would turn `?gender=` into the Male filter.
function genderParam(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1) return v;
  if (v === '0' || v === '1') return Number(v);
  return undefined;
}

export const characterListSearchSchema = z.object({
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  perPage: z.coerce.number().int().min(1).max(100).optional().catch(undefined),
  sort: z.enum(SORT_FIELDS).optional().catch(undefined),
  order: z.enum(['asc', 'desc']).optional().catch(undefined),
  name: z.unknown().transform(textParam).optional().catch(undefined),
  race: z.coerce.number().int().min(1).max(21).optional().catch(undefined),
  class: z.coerce.number().int().min(1).max(11).optional().catch(undefined),
  gender: z.unknown().transform(genderParam).optional().catch(undefined),
  guildName: z.unknown().transform(textParam).optional().catch(undefined),
  isBot: z
    .union([z.enum(['all', 'true', 'false']), z.boolean()])
    .transform((v): IsBotParam | undefined => (typeof v === 'boolean' ? (v ? 'true' : 'false') : v))
    .optional()
    .catch(undefined),
});

export type CharacterListSearch = z.infer<typeof characterListSearchSchema>;
export type SortField = (typeof SORT_FIELDS)[number];
export type SortOrder = 'asc' | 'desc';
export type IsBotParam = 'all' | 'true' | 'false';

export function effectivePage(search: CharacterListSearch): number {
  return search.page ?? DEFAULTS.page;
}

export function effectivePerPage(search: CharacterListSearch): number {
  return search.perPage ?? DEFAULTS.perPage;
}

export function effectiveSort(search: CharacterListSearch): SortField {
  return search.sort ?? DEFAULTS.sort;
}

export function effectiveOrder(search: CharacterListSearch): SortOrder {
  return search.order ?? DEFAULTS.order;
}

// Defaults (explicit or implied) are not sent to the API to keep query strings short.
export function searchToApiParams(search: CharacterListSearch, locale: string): URLSearchParams {
  const params = new URLSearchParams();
  if (search.page !== undefined && search.page !== DEFAULTS.page) params.set('page', String(search.page));
  if (search.perPage !== undefined && search.perPage !== DEFAULTS.perPage)
    params.set('perPage', String(search.perPage));
  if (search.sort !== undefined && search.sort !== DEFAULTS.sort) params.set('sort', search.sort);
  if (search.order !== undefined && search.order !== DEFAULTS.order) params.set('order', search.order);
  if (search.name !== undefined) params.set('name', search.name);
  if (search.race !== undefined) params.set('race', String(search.race));
  if (search.class !== undefined) params.set('class', String(search.class));
  if (search.gender !== undefined) params.set('gender', String(search.gender));
  if (search.guildName !== undefined) params.set('guildName', search.guildName);
  if (search.isBot !== undefined && search.isBot !== DEFAULTS.isBot) params.set('isBot', search.isBot);
  params.set('locale', locale);
  return params;
}

// Clicking a column header: same field flips direction, a new field sorts asc.
export function toggleSort(search: CharacterListSearch, field: SortField): CharacterListSearch {
  if (effectiveSort(search) === field) {
    const current = effectiveOrder(search);
    return { ...search, sort: field, order: current === 'asc' ? 'desc' : 'asc' };
  }
  return { ...search, sort: field, order: 'asc' };
}

// Any filter change narrows the result set: the user must land back on page 1.
export function withFilter(search: CharacterListSearch, patch: Partial<CharacterListSearch>): CharacterListSearch {
  return { ...search, ...patch, page: undefined };
}

function isFiltered(value: string | number | undefined): boolean {
  return value !== undefined;
}

export function hasActiveFilters(search: CharacterListSearch): boolean {
  return (
    isFiltered(search.name) ||
    isFiltered(search.race) ||
    isFiltered(search.class) ||
    isFiltered(search.gender) ||
    isFiltered(search.guildName) ||
    (search.isBot !== undefined && search.isBot !== DEFAULTS.isBot)
  );
}

// Paging never drops filters or sorting; out-of-range pages are clamped by the
// schema (page>=1) and by Pagination itself.
export function withPage(search: CharacterListSearch, page: number): CharacterListSearch {
  return { ...search, page };
}

// The segmented bots control's three states map onto the API's isBot values.
export type BotsChoice = 'all' | 'bots' | 'players';

export function botsChoiceToIsBot(choice: BotsChoice): IsBotParam {
  return choice === 'bots' ? 'true' : choice === 'players' ? 'false' : 'all';
}

export function isBotToBotsChoice(isBot: IsBotParam | undefined): BotsChoice {
  if (isBot === 'true') return 'bots';
  if (isBot === 'false') return 'players';
  return 'all';
}

// Clears filters and resets paging; sort/order and perPage are kept.
export function withoutFilters(search: CharacterListSearch): CharacterListSearch {
  return {
    sort: search.sort,
    order: search.order,
    perPage: search.perPage,
    page: undefined,
    name: undefined,
    race: undefined,
    class: undefined,
    gender: undefined,
    guildName: undefined,
    isBot: undefined,
  };
}
