import { z } from 'zod';
import {
  ARENA_BRACKETS,
  SKILL_CATEGORIES,
  TALENT_SPEC_BITS,
  type BracketRating,
  type CharacterDetail,
  type CharacterSkill,
  type TalentSpec,
  type TalentSpecBit,
  type TalentTree,
} from './dto';

// TanStack's search parsing JSON-parses every URL value, so `?isBot=false`
// arrives as the boolean false and `?race=4` as the number 4 (a value the
// parser cannot read stays a string). The schema therefore accepts both
// shapes per key. `.optional().catch(undefined)`: garbage in a hand-edited URL
// simply drops the param, and the API/UI apply the defaults below.

// Sort allowlist from the contract (parameters.sort.enum of GET /characters).
export const SORT_FIELDS = ['id', 'name', 'level', 'gender', 'race', 'class', 'isBot', 'guildName'] as const;

export const DEFAULTS = { page: 1, perPage: 50, sort: 'id', order: 'asc', isBot: 'all', faction: 'all' } as const;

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

// Contract enum [all, Alliance, Horde]. The case is exact — the API answers 400
// to `faction=horde` — so a hand-edited lowercase value falls back to the
// default rather than to a request the server would refuse. TanStack's parser
// keeps the word as it is, no coercion needed.
function factionParam(v: unknown): FactionParam | undefined {
  return v === 'all' || v === 'Alliance' || v === 'Horde' ? v : undefined;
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
  faction: z.unknown().transform(factionParam).optional().catch(undefined),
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

// The three states of ?faction=, in the order the control offers them. `all` is
// the contract's default and reaches neither the URL nor the API; the two words
// are spelled with the API's capitals because they are the same words the answer
// carries in the faction field of a row.
export const FACTION_FILTERS = ['all', 'Alliance', 'Horde'] as const;
export type FactionParam = (typeof FACTION_FILTERS)[number];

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

// Faction, like isBot, has an explicit "everything" value: the control shows it
// as pressed when the URL carries no faction at all.
export function effectiveFaction(search: CharacterListSearch): FactionParam {
  return search.faction ?? DEFAULTS.faction;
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
  if (search.faction !== undefined && search.faction !== DEFAULTS.faction)
    params.set('faction', search.faction);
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
    (search.isBot !== undefined && search.isBot !== DEFAULTS.isBot) ||
    (search.faction !== undefined && search.faction !== DEFAULTS.faction)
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
    faction: undefined,
    guildName: undefined,
    isBot: undefined,
  };
}

// --- one character: /characters/$name?tab= ---

// The rule the API applies to a name of the route: one to twelve Latin letters
// (openapi's pattern of the name path parameter). The route validates the
// segment with it, so a hand-typed `/characters/Ke%20NoSuch%20Name` answers with
// the message instead of a request the server would refuse with 400.
export const CHARACTER_NAME = /^[A-Za-z]{1,12}$/;

export function isCharacterName(name: string): boolean {
  return CHARACTER_NAME.test(name);
}

// The tabs of the page, in the order they are shown.
export const CHARACTER_TABS = ['overview', 'arena', 'talents', 'equipment', 'skills'] as const;
export type CharacterTab = (typeof CHARACTER_TABS)[number];
export const DEFAULT_TAB: CharacterTab = 'overview';

// Same rule as the list params: junk in the URL is not an error, it falls back
// to the default tab, and the default itself is never written to the URL.
export const characterCardSearchSchema = z.object({
  tab: z.enum(CHARACTER_TABS).optional().catch(undefined),
});

export type CharacterCardSearch = z.infer<typeof characterCardSearchSchema>;

// A tab exists only when the answer carries the block behind it: the seed has
// characters without an arena row and without a single learned talent, and those
// pages must not offer a tab that would show an empty panel. Overview is always
// there — its status line is the identity block, which the contract requires.
function tabHasData(tab: CharacterTab, detail: CharacterDetail): boolean {
  switch (tab) {
    case 'overview':
      return true;
    case 'arena': {
      const arena = detail.arena;
      // Both halves are optional on their own: a rating of a disbanded team and
      // a team that is not rated yet are different states of the same block.
      return (
        arena !== undefined &&
        ((arena.teams?.length ?? 0) > 0 || (arena.brackets?.length ?? 0) > 0)
      );
    }
    case 'talents':
      // The talents block is absent when the character holds no talent row, but
      // hasSecondBuild is a column of its own: the second build can be unlocked
      // while nothing anywhere was spent, and that is something the panel can say.
      return (detail.talents?.specs.length ?? 0) > 0 || detail.hasSecondBuild;
    case 'equipment':
      // The one tab that does not come from a block of this answer: gear is a
      // separate endpoint the card has not asked yet. Hiding it on a guess would
      // be inventing a fact, so the tab is always offered and the panel says
      // "nothing is equipped" when the answer turns out empty.
      return true;
    case 'skills':
      return detail.skills.length > 0;
  }
}

export function availableTabs(detail: CharacterDetail): CharacterTab[] {
  return CHARACTER_TABS.filter((tab) => tabHasData(tab, detail));
}

// The URL wins when its tab has data. A tab that has none shows the overview
// without rewriting the URL: a bookmark of ?tab=arena on a character without an
// arena stays the bookmark it was, and a shared link does not change somebody
// else's address bar under them.
export function resolveTab(tab: CharacterTab | undefined, available: CharacterTab[]): CharacterTab {
  return tab !== undefined && available.includes(tab) ? tab : DEFAULT_TAB;
}

// --- Talents: which builds exist, and what the page calls them ---------------

// The build the character is standing in. The server leaves the field out when
// the second build is not unlocked — with a single build "active" would be 1 for
// everybody and say nothing about this one — so the page marks the active build
// only when the server named one.
export function activeSpecOf(detail: CharacterDetail): TalentSpecBit | undefined {
  return detail.activeSpec;
}

/**
 * Builds to offer, in bit order (the order of specMask), whether or not the
 * answer carries numbers for them. A build that spent no point anywhere is
 * dropped from the answer, so an unlocked second build has to be added back:
 * showing it empty and saying so is the character's state, not a gap. A build
 * the character cannot open is never offered, and that is what `hasSecondBuild`
 * says.
 */
export function talentSpecs(detail: CharacterDetail): TalentSpec[] {
  const returned = detail.talents?.specs ?? [];
  if (!detail.hasSecondBuild) return returned;
  return TALENT_SPEC_BITS.map(
    (bit) => returned.find((s) => s.spec === bit) ?? { spec: bit, points: 0 },
  );
}

export type SpecChoice = {
  /** The build to show. */
  spec: TalentSpecBit;
  /** The build the character stands in, when the server named one. */
  active: TalentSpecBit | undefined;
  /** Whether a switcher earns its place: two builds to choose between. */
  switchable: boolean;
};

/**
 * Which build to show: the remembered choice while it exists, otherwise the
 * active one, otherwise the only one there is. Computed from the data on every
 * render, so a choice that stopped matching (refetch, another character) falls
 * back instead of showing a build that is not there.
 */
export function resolveSpec(
  selected: TalentSpecBit | null,
  specs: TalentSpec[],
  active: TalentSpecBit | undefined,
): SpecChoice {
  const chosen =
    specs.find((s) => s.spec === selected) ?? specs.find((s) => s.spec === active);
  return {
    spec: chosen?.spec ?? specs[0]?.spec ?? TALENT_SPEC_BITS[0],
    active,
    switchable: specs.length > 1,
  };
}

/**
 * Specialization of a build: the tree it spent the most points in, ties to the
 * earlier tree (lower tab — the order the rows are rendered in). The database
 * keeps no build names, and the backend's own note (acore-api
 * discovery/endpoint/api/v1/characters/03-spec.sql) says points alone disagree
 * with the class' real spec marker often enough that a spec name should not be
 * stated as a fact; the page therefore calls it a specialization of the build,
 * not the build. A build without trees has none to name.
 */
export function dominantTree(spec: TalentSpec): TalentTree | undefined {
  let best: TalentTree | undefined;
  for (const tree of spec.trees ?? []) {
    if (
      !best ||
      tree.points > best.points ||
      (tree.points === best.points && tree.tab < best.tab)
    ) {
      best = tree;
    }
  }
  return best;
}

/** Name of a tree from the dictionary; an unknown code is shown as its number. */
export function treeLabel(tree: TalentTree): string {
  return tree.treeName ?? String(tree.tab);
}

// Skills arrive in the order of the skill ids, which interleaves the categories,
// so the page groups them. The label of a group is the name that comes with the
// rows; a row whose category the dictionary does not know has no name and joins
// the uncategorized group at the end rather than a heading made up from its code.
export interface SkillGroup {
  categoryName: string | undefined;
  skills: CharacterSkill[];
}

export function groupSkills(skills: CharacterSkill[]): SkillGroup[] {
  const named: SkillGroup[] = SKILL_CATEGORIES.map((categoryName) => ({
    categoryName,
    skills: skills.filter((skill) => skill.categoryName === categoryName),
  })).filter((group) => group.skills.length > 0);
  const rest = skills.filter((skill) => skill.categoryName === undefined);
  return rest.length > 0 ? [...named, { categoryName: undefined, skills: rest }] : named;
}

// Personal arena ratings are ordered by the bracket, not by the slot number the
// database uses, so 2v2 comes before 3v3 whatever the column holds. A bracket the
// dictionary does not know keeps its slot order at the end.
export function sortBrackets(brackets: BracketRating[]): BracketRating[] {
  const known = ARENA_BRACKETS.map((bracket) =>
    brackets.filter((entry) => entry.bracket === bracket),
  );
  const rest = brackets.filter((entry) => entry.bracket === undefined);
  return known.flat().concat(rest);
}
