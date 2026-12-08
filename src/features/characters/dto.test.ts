import { describe, expect, expectTypeOf, it } from 'vitest';
import type { CatalogGuild } from '../catalog/dto';
import type { components, paths } from '../../shared/api/schema';
import charactersAll from '../../test/fixtures/characters-all.json';
import charactersSearch from '../../test/fixtures/characters-search.json';
import characterFull from '../../test/fixtures/character-full.json';
import characterPlain from '../../test/fixtures/character-plain.json';
import characterGuildLeader from '../../test/fixtures/character-guild-leader.json';
import characterAddClassBot from '../../test/fixtures/character-addclass-bot.json';
import characterArenaTeams from '../../test/fixtures/character-arena-teams.json';
import characterArenaRatings from '../../test/fixtures/character-arena-ratings.json';
import {
  CharacterCardSchema,
  CharacterDetailResponseSchema,
  CharacterListSchema,
  ListMetaSchema,
  type ArenaCard,
  type ArenaTeamCard,
  type BracketRating,
  type AchievementsSummary,
  type CharacterCard,
  type CharacterDetail,
  type CharacterDetailResponse,
  type CharacterList,
  type CharacterSkill,
  type GuildDetail,
  type ListMeta,
  type PvPCounters,
  type TalentsSummary,
  type TalentSpec,
  type TalentTree,
} from './dto';

describe('character DTO types', () => {
  it('stay identical to the generated contract types', () => {
    // Fails typecheck (tsc -b) when openapi.yaml drifts from these zod schemas.
    expectTypeOf<CharacterCard>().toEqualTypeOf<components['schemas']['CharacterCard']>();
    expectTypeOf<ListMeta>().toEqualTypeOf<components['schemas']['ListMeta']>();
    expectTypeOf<CharacterList>().toEqualTypeOf<
      paths['/api/v1/characters']['get']['responses'][200]['content']['application/json']
    >();
  });
});

describe('character DTO schemas', () => {
  it('accept the live response with a guild', () => {
    const parsed = CharacterListSchema.parse(charactersAll);
    expect(parsed.meta.total).toBeGreaterThan(0);
    const withGuild = parsed.data.filter((c) => c.guild !== undefined);
    expect(withGuild.length).toBeGreaterThan(0);
    expect(withGuild[0]?.guild?.name).toBeTruthy();
  });

  it('accept the live search response and keep guild absent, not null', () => {
    const parsed = CharacterListSchema.parse(charactersSearch);
    expect(parsed.data[0]?.name).toBe('Adnin');
    expect(Object.keys(parsed.data[0] ?? {})).toContain('guild');
  });

  it('require every field of a card (required list of the contract)', () => {
    const card = structuredClone((charactersAll.data ?? [])[0]);
    expect(CharacterCardSchema.safeParse(card).success).toBe(true);
    expect(CharacterCardSchema.safeParse({ ...card, faction: 'Neutral' }).success).toBe(false);
    expect(CharacterCardSchema.safeParse({ ...card, isBot: undefined }).success).toBe(false);
  });

  it('give the guild block of a card the same shape as a directory entry', () => {
    // Type level: one list feeds both ?guildName= and ?guildId=, so the card's
    // reference and the directory entry must not drift apart.
    expectTypeOf<NonNullable<CharacterCard['guild']>>().toEqualTypeOf<CatalogGuild>();
  });

  it('require the full meta envelope', () => {
    const meta = structuredClone(charactersAll.meta);
    expect(ListMetaSchema.safeParse(meta).success).toBe(true);
    expect(ListMetaSchema.safeParse({ ...meta, order: 'asc' }).success).toBe(true);
    expect(ListMetaSchema.safeParse({ ...meta, order: 'DESC' }).success).toBe(false);
  });
});

describe('character card DTO types', () => {
  it('stay identical to the generated contract types, block by block', () => {
    expectTypeOf<CharacterDetail>().toEqualTypeOf<components['schemas']['CharacterDetail']>();
    expectTypeOf<PvPCounters>().toEqualTypeOf<components['schemas']['PvPCounters']>();
    expectTypeOf<AchievementsSummary>().toEqualTypeOf<components['schemas']['AchievementsSummary']>();
    expectTypeOf<GuildDetail>().toEqualTypeOf<components['schemas']['GuildDetail']>();
    expectTypeOf<ArenaCard>().toEqualTypeOf<components['schemas']['ArenaCard']>();
    expectTypeOf<ArenaTeamCard>().toEqualTypeOf<components['schemas']['ArenaTeamCard']>();
    expectTypeOf<BracketRating>().toEqualTypeOf<components['schemas']['BracketRating']>();
    expectTypeOf<CharacterSkill>().toEqualTypeOf<components['schemas']['CharacterSkill']>();
    expectTypeOf<TalentsSummary>().toEqualTypeOf<components['schemas']['TalentsSummary']>();
    expectTypeOf<TalentSpec>().toEqualTypeOf<components['schemas']['TalentSpec']>();
    expectTypeOf<TalentTree>().toEqualTypeOf<components['schemas']['TalentTree']>();
  });

  it('answer one and the same envelope on both card routes', () => {
    expectTypeOf<CharacterDetailResponse>().toEqualTypeOf<
      paths['/api/v1/characters/{id}']['get']['responses'][200]['content']['application/json']
    >();
    expectTypeOf<CharacterDetailResponse>().toEqualTypeOf<
      paths['/api/v1/characters/by-name/{name}']['get']['responses'][200]['content']['application/json']
    >();
  });

  it('repeat the list card inside the card', () => {
    // The page shows the row it was opened from plus the blocks the card adds, so
    // nothing of the list card may drift away; the guild block gains the rank and
    // stays a superset of the directory entry the filter uses.
    expectTypeOf<Omit<CharacterDetail, 'guild'>>().toMatchTypeOf<Omit<CharacterCard, 'guild'>>();
    expectTypeOf<NonNullable<CharacterDetail['guild']>>().toMatchTypeOf<
      NonNullable<CharacterCard['guild']>
    >();
    expectTypeOf<NonNullable<CharacterDetail['guild']>>().toMatchTypeOf<CatalogGuild>();
  });
});

// The card fixtures are live answers of the seeded database, one per shape the
// contract writes as optional — none of them can show online = true or
// logout_time = 0, because the seed has neither, so those two cases are built
// from a clone below.
describe('character card DTO schemas', () => {
  it('accept the live card that carries every block', () => {
    const parsed = CharacterDetailResponseSchema.parse(characterFull);
    expect(parsed.data.name).toBe('Tatasia');
    expect(parsed.data.guild).toMatchObject({ id: 4, rank: 2, rankName: 'Veteran', isLeader: false });
    expect(parsed.data.achievements).toEqual({ count: 31, points: 305 });
    expect(parsed.data.arena?.teams).toHaveLength(1);
    expect(parsed.data.arena?.brackets).toHaveLength(1);
    // One build: no second build, so no activeSpec either — the server keeps the
    // field out when there is nothing to choose between.
    expect(parsed.data.hasSecondBuild).toBe(false);
    expect(parsed.data.activeSpec).toBeUndefined();
    expect(parsed.data.talents?.specs).toHaveLength(1);
    expect(parsed.data.talents?.specs[0]?.trees).toHaveLength(2);
    expect(parsed.data.botType).toBe(1);
    expect(parsed.data.botTypeName).toBe('RNDbot');
    expect(parsed.data.skills.length).toBeGreaterThan(0);
  });

  it('accept the live card that has no optional block at all', () => {
    const parsed = CharacterDetailResponseSchema.parse(characterPlain);
    // Absent, not null: the contract drops the whole block, so the key is not there.
    for (const key of ['guild', 'achievements', 'arena', 'talents', 'botType', 'botTypeName']) {
      expect(Object.keys(parsed.data)).not.toContain(key);
    }
    // Skills are never empty: even the level-1 character holds weapon rows.
    expect(parsed.data.skills.length).toBeGreaterThan(0);
    expect(parsed.data.pvp).toEqual({ honorPoints: 0, honorPointsToday: 0, kills: 0, killsToday: 0 });
  });

  it('read the leader flag and the rank label of a guild', () => {
    const leader = CharacterDetailResponseSchema.parse(characterGuildLeader).data;
    expect(leader.guild).toMatchObject({
      name: 'Restless Fools',
      rank: 0,
      rankName: 'Guild Master',
      isLeader: true,
    });
    expect(leader.botType).toBeUndefined(); // a player account has no bot-type row
    expect(Object.keys(leader)).not.toContain('arena');
  });

  it('read the two builds of the only seed character that unlocked the second', () => {
    const leader = CharacterDetailResponseSchema.parse(characterGuildLeader).data;
    expect(leader.hasSecondBuild).toBe(true);
    expect(leader.activeSpec).toBe(2);
    expect(leader.talents?.specs.map((spec) => spec.spec)).toEqual([1, 2]);
    expect(leader.talents?.specs.map((spec) => spec.points)).toEqual([28, 13]);
  });

  it('refuse a build bit outside the specMask bits', () => {
    // The contract closes the enum to 1 and 2; anything else is not this column.
    const card = structuredClone(characterGuildLeader) as { data: Record<string, unknown> };
    (card.data.talents as { specs: Array<Record<string, unknown>> }).specs[0]!.spec = 3;
    expect(CharacterDetailResponseSchema.safeParse(card).success).toBe(false);
  });

  it('read the bot type of a bot account', () => {
    const addClass = CharacterDetailResponseSchema.parse(characterAddClassBot).data;
    expect(addClass.botType).toBe(2);
    expect(addClass.botTypeName).toBe('AddClass');
    expect(Object.keys(addClass)).not.toContain('guild');
  });

  it('keep the two halves of the arena independent', () => {
    // 9 Merinna: a rating whose team was disbanded.
    const ratings = CharacterDetailResponseSchema.parse(characterArenaRatings).data;
    expect(ratings.arena?.brackets).toHaveLength(1);
    expect(ratings.arena?.teams).toBeUndefined();

    // 346 Zanlatha: three teams, captain of two of them.
    const teams = CharacterDetailResponseSchema.parse(characterArenaTeams).data;
    expect(teams.arena?.teams).toHaveLength(3);
    expect(teams.arena?.teams?.filter((team) => team.isCaptain)).toHaveLength(2);

    // The other half of the same shape — a roster that is not rated yet — is built
    // from a clone, because the seed keeps every team of the fixtures rated.
    const card = structuredClone(characterArenaTeams) as { data: Record<string, unknown> };
    delete (card.data.arena as Record<string, unknown>).brackets;
    const unrated = CharacterDetailResponseSchema.parse(card).data;
    expect(unrated.arena?.brackets).toBeUndefined();
    expect(unrated.arena?.teams).toHaveLength(3);
  });

  it('take lastSeenAt as null, the only null of the card', () => {
    // logout_time = 0 means "no logout recorded"; the seed has no such row, so the
    // shape is written here instead.
    const card = structuredClone(characterFull) as { data: Record<string, unknown> };
    card.data.lastSeenAt = null;
    expect(CharacterDetailResponseSchema.safeParse(card).success).toBe(true);
  });

  it('survive a dictionary name missing for a code it does not know', () => {
    const card = structuredClone(characterFull) as { data: Record<string, unknown> };
    delete (card.data.guild as Record<string, unknown>).rankName;
    delete card.data.talents;
    (card.data.skills as Array<Record<string, unknown>>).forEach((skill) => {
      delete skill.skillName;
      delete skill.categoryName;
    });
    (card.data.arena as Record<string, unknown>).teams = [
      { id: 1, name: 'Team', type: 7, rating: 100, isCaptain: false },
    ];
    expect(CharacterDetailResponseSchema.safeParse(card).success).toBe(true);
  });

  it('require the blocks that are never dropped', () => {
    for (const key of [
      'pvp',
      'skills',
      'creationDate',
      'online',
      'lastSeenAt',
      'moneyCopper',
      'hasSecondBuild',
    ]) {
      const card = structuredClone(characterFull) as { data: Record<string, unknown> };
      delete card.data[key];
      expect(CharacterDetailResponseSchema.safeParse(card).success).toBe(false);
    }
    // An optional block may be absent, but never written as null.
    const card = structuredClone(characterFull) as { data: Record<string, unknown> };
    card.data.guild = null;
    expect(CharacterDetailResponseSchema.safeParse(card).success).toBe(false);
  });

  it('reject the enum values the contract does not list', () => {
    const wrongBotType = structuredClone(characterFull) as { data: Record<string, unknown> };
    wrongBotType.data.botTypeName = 'Nope';
    expect(CharacterDetailResponseSchema.safeParse(wrongBotType).success).toBe(false);

    const wrongBracket = structuredClone(characterFull) as { data: Record<string, unknown> };
    (wrongBracket.data.arena as Record<string, unknown>).brackets = [
      { slot: 0, bracket: '4v4', mmr: 1, maxMmr: 1 },
    ];
    expect(CharacterDetailResponseSchema.safeParse(wrongBracket).success).toBe(false);
  });
});
