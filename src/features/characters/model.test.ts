import { describe, expect, it } from 'vitest';
import {
  botsChoiceToIsBot,
  characterListSearchSchema,
  DEFAULTS,
  effectiveOrder,
  effectivePage,
  effectiveSort,
  hasActiveFilters,
  isBotToBotsChoice,
  searchToApiParams,
  toggleSort,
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

  it('applies defaults through the effective* helpers', () => {
    const empty = characterListSearchSchema.parse({});
    expect(effectivePage(empty)).toBe(DEFAULTS.page);
    expect(effectiveSort(empty)).toBe(DEFAULTS.sort);
    expect(effectiveOrder(empty)).toBe(DEFAULTS.order);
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
    const explicit = characterListSearchSchema.parse({ page: '1', sort: 'id', isBot: 'all' });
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
    expect(params.get('guildName')).toBe('Килька');
    expect(params.get('isBot')).toBe('true');
    expect(params.get('locale')).toBe('ruRU');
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
