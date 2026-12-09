import { describe, expect, it } from 'vitest';
import {
  CharacterDetailResponseSchema,
  SKILL_CATEGORIES,
  type BracketRating,
  type CharacterSkill,
} from './dto';
import characterFull from '../../test/fixtures/character-full.json';
import characterPlain from '../../test/fixtures/character-plain.json';
import characterGuildLeader from '../../test/fixtures/character-guild-leader.json';
import characterArenaTeams from '../../test/fixtures/character-arena-teams.json';
import characterArenaRatings from '../../test/fixtures/character-arena-ratings.json';
import {
  activeSpecOf,
  availableTabs,
  botsChoiceToIsBot,
  characterCardSearchSchema,
  characterListSearchSchema,
  DEFAULTS,
  DEFAULT_TAB,
  dominantTree,
  effectiveFaction,
  effectiveOrder,
  effectivePage,
  effectiveSort,
  groupSkills,
  hasActiveFilters,
  isBotToBotsChoice,
  isCharacterName,
  resolveSpec,
  resolveTab,
  searchToApiParams,
  sortBrackets,
  talentSpecs,
  toggleSort,
  treeLabel,
  withoutFilters,
  withFilter,
  withPage,
} from './model';

describe('characterListSearchSchema', () => {
  it('produces no explicit params for an empty URL (defaults live in the API)', () => {
    expect(characterListSearchSchema.parse({})).toEqual({
      page: undefined,
      perPage: undefined,
      sort: undefined,
      order: undefined,
      name: undefined,
      race: undefined,
      class: undefined,
      gender: undefined,
      faction: undefined,
      guildName: undefined,
      isBot: undefined,
    });
  });

  it('coerces URL string values to their types', () => {
    const parsed = characterListSearchSchema.parse({
      page: '3',
      perPage: '25',
      sort: 'level',
      order: 'desc',
      name: '  ork  ',
      race: '4',
      class: '9',
      gender: '1',
      faction: 'Horde',
      guildName: 'Sturgeon Empire',
      isBot: 'false',
    });
    expect(parsed).toEqual({
      page: 3,
      perPage: 25,
      sort: 'level',
      order: 'desc',
      name: 'ork',
      race: 4,
      class: 9,
      gender: 1,
      faction: 'Horde',
      guildName: 'Sturgeon Empire',
      isBot: 'false',
    });
  });

  it('drops garbage URL values instead of throwing', () => {
    const parsed = characterListSearchSchema.parse({
      page: '0',
      perPage: '999999',
      sort: 'DROP TABLE',
      order: 'sideways',
      race: '9999',
      class: '-3',
      gender: '2',
      // The API is exact about the case of a faction and answers 400 to anything
      // outside its enum, so a hand-typed lowercase word must not reach it.
      faction: 'horde',
      name: '',
      guildName: '   ',
      isBot: 'maybe',
    });
    expect(parsed).toEqual({
      page: undefined,
      perPage: undefined,
      sort: undefined,
      order: undefined,
      name: undefined,
      race: undefined,
      class: undefined,
      gender: undefined,
      faction: undefined,
      guildName: undefined,
      isBot: undefined,
    });
  });

  it('keeps gender=0 (Male) as a real filter and treats an empty value as unset', () => {
    // Gender codes start at 0, so "no filter" cannot be expressed by 0.
    expect(characterListSearchSchema.parse({ gender: '0' }).gender).toBe(0);
    expect(characterListSearchSchema.parse({ gender: '' }).gender).toBeUndefined();
    expect(characterListSearchSchema.parse({ gender: 'female' }).gender).toBeUndefined();
    expect(hasActiveFilters(characterListSearchSchema.parse({ gender: '0' }))).toBe(true);
  });

  it('accepts primitives already coerced by the URL parser', () => {
    // TanStack JSON-parses values: booleans and numbers arrive as such.
    const parsed = characterListSearchSchema.parse({
      page: 3,
      isBot: false,
      race: 4,
      name: 25,
    });
    expect(parsed.page).toBe(3);
    expect(parsed.isBot).toBe('false');
    expect(parsed.race).toBe(4);
    expect(parsed.name).toBe('25');
  });

  it('reads a faction by the exact word the contract carries', () => {
    // The enum is [all, Alliance, Horde] and the server is case-exact, so the
    // capital letters of the URL are the capital letters of the answer's faction.
    expect(characterListSearchSchema.parse({ faction: 'Alliance' }).faction).toBe('Alliance');
    expect(characterListSearchSchema.parse({ faction: 'Horde' }).faction).toBe('Horde');
    expect(characterListSearchSchema.parse({ faction: 'all' }).faction).toBe('all');
  });

  it('applies defaults through the effective* helpers', () => {
    const empty = characterListSearchSchema.parse({});
    expect(effectivePage(empty)).toBe(DEFAULTS.page);
    expect(effectiveSort(empty)).toBe(DEFAULTS.sort);
    expect(effectiveOrder(empty)).toBe(DEFAULTS.order);
    // An absent faction is the control's "All" state, not an unset one.
    expect(effectiveFaction(empty)).toBe('all');
    expect(effectiveFaction(characterListSearchSchema.parse({ faction: 'Horde' }))).toBe('Horde');
    const set = characterListSearchSchema.parse({ page: '4', sort: 'name' });
    expect(effectivePage(set)).toBe(4);
    expect(effectiveSort(set)).toBe('name');
  });
});

describe('searchToApiParams', () => {
  const base = characterListSearchSchema.parse({});

  it('omits defaults but always sends locale', () => {
    expect(searchToApiParams(base, 'enUS').toString()).toBe('locale=enUS');
  });

  it('omits params set to their default values explicitly', () => {
    const explicit = characterListSearchSchema.parse({ page: '1', sort: 'id', isBot: 'all', faction: 'all' });
    expect(searchToApiParams(explicit, 'enUS').toString()).toBe('locale=enUS');
  });

  it('sends every non-default value', () => {
    const search = characterListSearchSchema.parse({
      page: 2,
      perPage: 10,
      sort: 'guildName',
      order: 'desc',
      name: 'Экс',
      race: 4,
      class: 3,
      gender: 0,
      faction: 'Alliance',
      guildName: 'Килька',
      isBot: 'true',
    });
    const params = searchToApiParams(search, 'ruRU');
    expect(params.get('page')).toBe('2');
    expect(params.get('perPage')).toBe('10');
    expect(params.get('sort')).toBe('guildName');
    expect(params.get('order')).toBe('desc');
    expect(params.get('name')).toBe('Экс');
    expect(params.get('race')).toBe('4');
    expect(params.get('class')).toBe('3');
    expect(params.get('gender')).toBe('0');
    expect(params.get('faction')).toBe('Alliance');
    expect(params.get('guildName')).toBe('Килька');
    expect(params.get('isBot')).toBe('true');
    expect(params.get('locale')).toBe('ruRU');
  });
});

describe('the faction filter', () => {
  // Faction is derived from the race by the server, so the URL only names the word
  // and the set of races behind it stays the backend's business.
  it('sends a named faction and never the default one', () => {
    const all = characterListSearchSchema.parse({ faction: 'all' });
    expect(searchToApiParams(all, 'enUS').has('faction')).toBe(false);
    const horde = characterListSearchSchema.parse({ faction: 'Horde' });
    expect(searchToApiParams(horde, 'enUS').get('faction')).toBe('Horde');
  });

  it('counts a named faction as an active filter and clears it with the rest', () => {
    const set = characterListSearchSchema.parse({ faction: 'Alliance' });
    expect(hasActiveFilters(set)).toBe(true);
    // `all` is the control's own first state, not a narrowing.
    expect(hasActiveFilters(characterListSearchSchema.parse({ faction: 'all' }))).toBe(false);
    expect(withoutFilters(set).faction).toBeUndefined();
  });

  it('leaves a faction/race combination to the API', () => {
    // The contract answers an empty list (total 0) for a pairing that cannot
    // exist, not a 400: the page shows the empty state rather than rewriting the
    // race the reader chose.
    const params = searchToApiParams(characterListSearchSchema.parse({ faction: 'Horde', race: 4 }), 'enUS');
    expect(params.get('faction')).toBe('Horde');
    expect(params.get('race')).toBe('4');
  });
});

describe('the guild search term', () => {
  // ?guildName= is a substring filter now (the contract says so), so the URL
  // layer must treat it exactly like ?name=: a term, not a whole guild name.
  it('passes a partial term through to the API untouched', () => {
    const parsed = characterListSearchSchema.parse({ guildName: '  sturg' });
    expect(parsed.guildName).toBe('sturg');
    expect(searchToApiParams(parsed, 'enUS').get('guildName')).toBe('sturg');
  });

  it('keeps spaces inside a term, so a two-word guild stays searchable', () => {
    const parsed = characterListSearchSchema.parse({ guildName: 'sturgeon emp' });
    expect(searchToApiParams(parsed, 'enUS').get('guildName')).toBe('sturgeon emp');
  });

  it('treats a term of only spaces as unset, like the name term', () => {
    expect(characterListSearchSchema.parse({ guildName: '   ' }).guildName).toBeUndefined();
    const params = searchToApiParams(characterListSearchSchema.parse({ guildName: '' }), 'enUS');
    expect(params.has('guildName')).toBe(false);
  });
});

describe('toggleSort', () => {  const base = characterListSearchSchema.parse({});

  it('picks a new field asc', () => {
    expect(toggleSort(base, 'level')).toMatchObject({ sort: 'level', order: 'asc' });
  });

  it('flips direction on the same field, including implied asc', () => {
    expect(toggleSort(base, 'level')).toMatchObject({ order: 'asc' });
    expect(toggleSort(toggleSort(base, 'level'), 'level')).toMatchObject({ order: 'desc' });
    expect(toggleSort(toggleSort(toggleSort(base, 'level'), 'level'), 'level')).toMatchObject({
      order: 'asc',
    });
  });

  it('keeps filters untouched', () => {
    const filtered = characterListSearchSchema.parse({ name: 'ork', page: 4 });
    expect(toggleSort(filtered, 'race')).toMatchObject({ sort: 'race', name: 'ork', page: 4 });
  });
});

describe('withFilter', () => {
  it('resets paging on every filter change', () => {
    const deep = characterListSearchSchema.parse({ page: 7 });
    expect(effectivePage(withFilter(deep, { race: 4 }))).toBe(1);
    expect(effectivePage(withFilter(deep, { name: 'x' }))).toBe(1);
  });

  it('keeps the other params', () => {
    const deep = characterListSearchSchema.parse({ page: 7, sort: 'level' });
    expect(withFilter(deep, { isBot: 'false' })).toMatchObject({ sort: 'level', isBot: 'false' });
  });
});

describe('hasActiveFilters', () => {
  it('ignores defaults and implied values', () => {
    expect(hasActiveFilters(characterListSearchSchema.parse({}))).toBe(false);
    expect(hasActiveFilters(characterListSearchSchema.parse({ isBot: 'all' }))).toBe(false);
    expect(hasActiveFilters(characterListSearchSchema.parse({ page: 3 }))).toBe(false);
  });

  it('detects real narrowing', () => {
    expect(hasActiveFilters(characterListSearchSchema.parse({ name: 'x' }))).toBe(true);
    expect(hasActiveFilters(characterListSearchSchema.parse({ guildName: 'g' }))).toBe(true);
    expect(hasActiveFilters(characterListSearchSchema.parse({ isBot: 'true' }))).toBe(true);
    expect(hasActiveFilters(characterListSearchSchema.parse({ gender: 1 }))).toBe(true);
  });
});

describe('withPage', () => {
  it('changes only the page', () => {
    const search = characterListSearchSchema.parse({ name: 'x', sort: 'level', page: 1 });
    expect(withPage(search, 4)).toEqual({ ...search, page: 4 });
  });
});

describe('withoutFilters', () => {
  it('drops filters and paging but keeps sort, order and perPage', () => {
    const messy = characterListSearchSchema.parse({
      page: 5,
      perPage: 25,
      sort: 'level',
      order: 'desc',
      name: 'x',
      race: 4,
      class: 3,
      gender: 1,
      guildName: 'g',
      isBot: 'true',
    });
    const cleared = withoutFilters(messy);
    expect(hasActiveFilters(cleared)).toBe(false);
    expect(effectivePage(cleared)).toBe(1);
    expect(cleared.perPage).toBe(25);
    expect(cleared.sort).toBe('level');
    expect(cleared.order).toBe('desc');
  });
});

describe('bots choice mapping', () => {
  it('round-trips the segment states through the API parameter', () => {
    expect(botsChoiceToIsBot('all')).toBe('all');
    expect(botsChoiceToIsBot('bots')).toBe('true');
    expect(botsChoiceToIsBot('players')).toBe('false');
    expect(isBotToBotsChoice(undefined)).toBe('all');
    expect(isBotToBotsChoice('all')).toBe('all');
    expect(isBotToBotsChoice('true')).toBe('bots');
    expect(isBotToBotsChoice('false')).toBe('players');
  });
});

// --- one character page ---

describe('isCharacterName', () => {
  it('follows the rule of the contract: one to twelve Latin letters', () => {
    expect(isCharacterName('Adnin')).toBe(true);
    expect(isCharacterName('a')).toBe(true);
    expect(isCharacterName('abcdefghijkl')).toBe(true);
    // The same rejections the API answers with 400.
    expect(isCharacterName('abcdefghijklmnop')).toBe(false); // 16 letters
    expect(isCharacterName('')).toBe(false);
    expect(isCharacterName('Keles1')).toBe(false);
    expect(isCharacterName('Kel-es')).toBe(false);
    expect(isCharacterName('Келес')).toBe(false);
    expect(isCharacterName('Ke les')).toBe(false);
  });
});

describe('characterCardSearchSchema', () => {
  it('keeps a known tab and drops an unknown one to the default', () => {
    expect(characterCardSearchSchema.parse({ tab: 'arena' })).toEqual({ tab: 'arena' });
    expect(characterCardSearchSchema.parse({ tab: 'equipment' })).toEqual({ tab: 'equipment' });
    expect(characterCardSearchSchema.parse({ tab: 'nope' })).toEqual({ tab: undefined });
    expect(characterCardSearchSchema.parse({})).toEqual({ tab: undefined });
  });
});

describe('availableTabs', () => {
  it('offers every tab for the character that has every block', () => {
    const detail = CharacterDetailResponseSchema.parse(characterFull).data;
    expect(availableTabs(detail)).toEqual([
      'overview',
      'arena',
      'talents',
      'equipment',
      'skills',
    ]);
  });

  it('offers overview, equipment and skills only for the character without optional blocks', () => {
    const detail = CharacterDetailResponseSchema.parse(characterPlain).data;
    expect(availableTabs(detail)).toEqual(['overview', 'equipment', 'skills']);
  });

  it('offers the equipment tab whatever the card carries', () => {
    // Gear is a separate endpoint: the card cannot know whether it is empty, so it
    // never hides the tab on a guess — the panel says so when the answer is empty.
    for (const fixture of [characterFull, characterPlain]) {
      expect(availableTabs(CharacterDetailResponseSchema.parse(fixture).data)).toContain(
        'equipment',
      );
    }
  });

  it('offers the arena tab when only one half of the block has rows', () => {
    // 9 Merinna keeps a rating of a team that is gone.
    const ratings = CharacterDetailResponseSchema.parse(characterArenaRatings).data;
    expect(availableTabs(ratings)).toContain('arena');

    const card = structuredClone(characterArenaTeams) as { data: Record<string, unknown> };
    delete (card.data.arena as Record<string, unknown>).brackets;
    const teams = CharacterDetailResponseSchema.parse(card).data;
    expect(availableTabs(teams)).toContain('arena');

    // Both halves empty is the same page state as no block at all.
    const empty = structuredClone(characterArenaTeams) as { data: Record<string, unknown> };
    empty.data.arena = { teams: [], brackets: [] };
    expect(availableTabs(CharacterDetailResponseSchema.parse(empty).data)).not.toContain('arena');
  });

  it('drops the talents tab when the block holds nothing learned', () => {
    const card = structuredClone(characterFull) as { data: Record<string, unknown> };
    card.data.talents = { specs: [] };
    expect(availableTabs(CharacterDetailResponseSchema.parse(card).data)).not.toContain('talents');
  });

  it('keeps the talents tab for a second build that is open but spent nothing', () => {
    // The server drops a build without talent rows, so this state arrives as
    // hasSecondBuild with no block to back it — and the page can say it out loud.
    const card = structuredClone(characterFull) as { data: Record<string, unknown> };
    delete card.data.talents;
    card.data.hasSecondBuild = true;
    const detail = CharacterDetailResponseSchema.parse(card).data;
    expect(availableTabs(detail)).toContain('talents');
    expect(talentSpecs(detail)).toEqual([
      { spec: 1, points: 0 },
      { spec: 2, points: 0 },
    ]);
  });
});

describe('resolveTab', () => {
  it('reads the tab of the URL when the card has data for it', () => {
    expect(resolveTab('talents', ['overview', 'talents'])).toBe('talents');
  });

  it('shows the overview for a tab the card has no data for', () => {
    expect(resolveTab('arena', ['overview', 'skills'])).toBe(DEFAULT_TAB);
    expect(resolveTab(undefined, ['overview', 'arena'])).toBe(DEFAULT_TAB);
  });
});

describe('talent builds', () => {
  // 2 Tatasia spent her 71 points in one build; 2507 Keles is the only seed
  // character with the second build open, standing in it.
  const oneBuild = CharacterDetailResponseSchema.parse(characterFull).data;
  const twoBuilds = CharacterDetailResponseSchema.parse(characterGuildLeader).data;

  it('knows the active build only when the server named one', () => {
    expect(activeSpecOf(oneBuild)).toBeUndefined();
    expect(activeSpecOf(twoBuilds)).toBe(2);
  });

  it('lists the builds the character can open, in bit order', () => {
    expect(talentSpecs(oneBuild).map((s) => s.spec)).toEqual([1]);
    expect(talentSpecs(twoBuilds).map((s) => s.spec)).toEqual([1, 2]);
    expect(talentSpecs(twoBuilds).map((s) => s.points)).toEqual([28, 13]);
  });

  it('adds back the open build the server dropped for holding no points', () => {
    const card = structuredClone(characterGuildLeader) as { data: Record<string, unknown> };
    card.data.talents = {
      specs: [{ spec: 1, points: 28, trees: [{ tab: 1, treeName: 'Holy', points: 7 }] }],
    };
    const detail = CharacterDetailResponseSchema.parse(card).data;
    expect(talentSpecs(detail)).toEqual([
      ...detail.talents!.specs,
      { spec: 2, points: 0 },
    ]);
  });

  it('leaves a closed second build out of the offer entirely', () => {
    const card = structuredClone(characterGuildLeader) as { data: Record<string, unknown> };
    card.data.hasSecondBuild = false;
    delete card.data.activeSpec;
    const detail = CharacterDetailResponseSchema.parse(card).data;
    expect(talentSpecs(detail).map((s) => s.spec)).toEqual([1, 2]);
    // Closed here means the fixture shape, not the server's: the server would
    // have dropped the second build from specs as well. What must not happen is
    // inventing a third one or marking anything active.
    expect(activeSpecOf(detail)).toBeUndefined();
  });

  it('shows the active build by default and keeps a choice that still exists', () => {
    const specs = talentSpecs(twoBuilds);
    expect(resolveSpec(null, specs, 2)).toEqual({ spec: 2, active: 2, switchable: true });
    expect(resolveSpec(1, specs, 2).spec).toBe(1);
  });

  it('falls back when the remembered build is not on offer', () => {
    const one = talentSpecs(oneBuild);
    expect(resolveSpec(2, one, undefined)).toEqual({ spec: 1, active: undefined, switchable: false });
    // Nothing on offer at all: no build to show, and no switcher to draw.
    expect(resolveSpec(null, [], undefined)).toEqual({
      spec: 1,
      active: undefined,
      switchable: false,
    });
  });

  it('names the specialization by the tree the build spent most points in', () => {
    const [first, second] = talentSpecs(twoBuilds);
    expect(dominantTree(first!)?.treeName).toBe('Retribution'); // 7/5/16
    expect(dominantTree(second!)?.treeName).toBe('Holy'); // 10/2/1
    expect(dominantTree(talentSpecs(oneBuild)[0]!)?.treeName).toBe('Protection'); // 53/18
  });

  it('breaks a tie toward the earlier tree and shows an unnamed tree as a number', () => {
    const spec = {
      spec: 1 as const,
      points: 8,
      trees: [
        { tab: 3, points: 4 },
        { tab: 2, treeName: 'Frost', points: 4 },
      ],
    };
    expect(dominantTree(spec)?.tab).toBe(2);
    expect(treeLabel(dominantTree(spec)!)).toBe('Frost');
    expect(treeLabel({ tab: 3, points: 4 })).toBe('3');
  });

  it('has no specialization for a build without trees', () => {
    expect(dominantTree({ spec: 2, points: 0 })).toBeUndefined();
  });
});

describe('groupSkills', () => {
  it('groups the rows by the category name that comes with them', () => {
    const detail = CharacterDetailResponseSchema.parse(characterFull).data;
    const groups = groupSkills(detail.skills);
    const names = groups.map((group) => group.categoryName);
    // The order of the contract, not the order the rows arrive in.
    const named = names.filter((name): name is string => name !== undefined);
    expect(named).toEqual(SKILL_CATEGORIES.filter((name) => named.includes(name)));
    // Nothing is lost or counted twice.
    expect(groups.flatMap((group) => group.skills.map((skill) => skill.skill)).sort(byId)).toEqual(
      detail.skills.map((skill) => skill.skill).sort(byId),
    );
    for (const group of groups) {
      expect(group.skills.length).toBeGreaterThan(0);
      for (const skill of group.skills) expect(skill.categoryName).toBe(group.categoryName);
    }
  });

  it('puts the rows whose category has no name last', () => {
    const skills = [
      { skill: 1, categoryName: 'Generic', value: 1, max: 1 },
      { skill: 2, value: 1, max: 1 },
      { skill: 3, categoryName: 'Weapons', value: 1, max: 1 },
    ] satisfies CharacterSkill[];
    expect(groupSkills(skills).map((group) => group.categoryName)).toEqual([
      'Weapons',
      'Generic',
      undefined,
    ]);
  });

  it('leaves an empty list empty', () => {
    expect(groupSkills([])).toEqual([]);
  });
});

describe('sortBrackets', () => {
  it('orders the ratings by bracket, unknown ones last', () => {
    const brackets = [
      { slot: 2, bracket: '5v5', mmr: 1, maxMmr: 1 },
      { slot: 0, bracket: '2v2', mmr: 2, maxMmr: 2 },
      { slot: 1, mmr: 3, maxMmr: 3 },
      { slot: 3, bracket: '3v3', mmr: 4, maxMmr: 4 },
    ] satisfies BracketRating[];
    expect(sortBrackets(brackets).map((entry) => entry.mmr)).toEqual([2, 4, 1, 3]);
  });
});

function byId(a: number, b: number): number {
  return a - b;
}
