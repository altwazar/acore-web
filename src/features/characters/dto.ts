import { z } from 'zod';

// zod mirrors of the acore-api contract components (CharacterCard, ListMeta in
// openapi.yaml). src/shared/api/schema.d.ts is generated from the same contract;
// dto.test.ts pins these schemas to it with expectTypeOf so drift fails typecheck.

// The identity block of a character: GET /characters repeats it, and
// GET /characters/{id} repeats it as well (openapi keeps CharacterDetail
// standalone rather than composed of CharacterCard, so the fields are listed
// once here and spread into both schemas).
const identityFields = {
  id: z.number(),
  name: z.string(),
  level: z.number(),
  gender: z.number(),
  genderName: z.enum(['Male', 'Female']),
  race: z.number(),
  raceName: z.string(),
  faction: z.enum(['Alliance', 'Horde']),
  class: z.number(),
  className: z.string(),
};

export const CharacterCardSchema = z.object({
  ...identityFields,
  isBot: z.boolean(),
  // Absent for guildless characters (never null), see the contract.
  guild: z.object({ id: z.number(), name: z.string() }).optional(),
});

export const ListMetaSchema = z.object({
  page: z.number(),
  perPage: z.number(),
  total: z.number(),
  locale: z.string(),
  sort: z.string(),
  order: z.enum(['asc', 'desc']),
});

// --- blocks of GET /characters/{id} and GET /characters/by-name/{name} ---

export const PvPCountersSchema = z.object({
  honorPoints: z.number(),
  honorPointsToday: z.number(),
  kills: z.number(),
  killsToday: z.number(),
});

export const AchievementsSummarySchema = z.object({
  count: z.number(),
  points: z.number(),
});

// The guild block of the list plus the rank; rankName is missing only when the
// member points at a guild_rank row that does not exist.
export const GuildDetailSchema = z.object({
  id: z.number(),
  name: z.string(),
  rank: z.number(),
  rankName: z.string().optional(),
  isLeader: z.boolean(),
});

// Both enums are exported in the order the contract lists them: the page uses
// that order to lay out its groups, while the labels themselves stay data.
export const ARENA_BRACKETS = ['2v2', '3v3', '5v5'] as const;
const ArenaBracketSchema = z.enum(ARENA_BRACKETS);

export const ArenaTeamCardSchema = z.object({
  id: z.number(),
  name: z.string(),
  type: z.number(),
  // The label of the code; absent for a code the dictionary does not know.
  bracket: ArenaBracketSchema.optional(),
  rating: z.number(),
  isCaptain: z.boolean(),
});

export const BracketRatingSchema = z.object({
  slot: z.number(),
  bracket: ArenaBracketSchema.optional(),
  mmr: z.number(),
  maxMmr: z.number(),
});

// Both halves of the arena are optional on their own: a rating of a disbanded
// team and a team that has no rating yet both exist in the database.
export const ArenaCardSchema = z.object({
  teams: z.array(ArenaTeamCardSchema).optional(),
  brackets: z.array(BracketRatingSchema).optional(),
});

// The skill categories of the dictionary, in the order the contract lists them;
// the page groups skills by them (model.ts), so the list is exported too.
export const SKILL_CATEGORIES = [
  'Weapons',
  'Class',
  'Armor',
  'Secondary',
  'Languages',
  'Professions',
  'Generic',
] as const;

export const CharacterSkillSchema = z.object({
  skill: z.number(),
  skillName: z.string().optional(),
  category: z.number().optional(),
  categoryName: z.enum(SKILL_CATEGORIES).optional(),
  value: z.number(),
  max: z.number(),
});

// The two talent groups a character may own. The bit of character_talent.specMask
// is their only stable id: the database holds no build names, and the API says so
// (acore-api discovery/endpoint/api/v1/characters/03-spec.sql), so the frontend
// never invents one — it labels a build by the bit and names a specialization by
// the tree that build spent most points in.
export const TALENT_SPEC_BITS = [1, 2] as const;
const specBit = z.union([z.literal(TALENT_SPEC_BITS[0]), z.literal(TALENT_SPEC_BITS[1])]);
export type TalentSpecBit = z.infer<typeof specBit>;

export const TalentTreeSchema = z.object({
  tab: z.number(),
  treeName: z.string().optional(),
  // Points, not spells: the answer sums aowow_talents.rank, so a talent bought
  // twice weighs twice.
  points: z.number(),
});

export const TalentSpecSchema = z.object({
  spec: specBit,
  points: z.number(),
  // A tree the build spent no point in is dropped, and a build without trees is
  // dropped whole — so a build here always has something to show.
  trees: z.array(TalentTreeSchema).optional(),
});

export const TalentsSummarySchema = z.object({
  specs: z.array(TalentSpecSchema),
});

// The card. A block is absent when there are no rows for it (guild, achievements,
// arena, talents, botType) — never null. The one null is lastSeenAt, where the
// server reads logout_time = 0 as "no logout recorded".
//
// The appearance codes (skin, face, hairStyle, hairColor, facialStyle) stay in
// the schema even though the page does not show them: the contract requires them,
// and the type test below pins the schema to the contract, so a drift there
// breaks the build. Their names are not in the database, so showing them would
// mean inventing a dictionary on the frontend.
export const CharacterDetailSchema = z.object({
  ...identityFields,
  skin: z.number(),
  face: z.number(),
  hairStyle: z.number(),
  hairColor: z.number(),
  facialStyle: z.number(),
  creationDate: z.string(),
  online: z.boolean(),
  lastSeenAt: z.string().nullable(),
  timePlayedSeconds: z.number(),
  levelTimeSeconds: z.number(),
  moneyCopper: z.number(),
  pvp: PvPCountersSchema,
  achievements: AchievementsSummarySchema.optional(),
  guild: GuildDetailSchema.optional(),
  arena: ArenaCardSchema.optional(),
  // Skills are never empty: even a level-1 character holds weapon and language rows.
  skills: z.array(CharacterSkillSchema),
  talents: TalentsSummarySchema.optional(),
  hasSecondBuild: z.boolean(),
  // Only answered when the second build is open at all: with one build the value
  // would be 1 for every character on the server and say nothing about this one.
  activeSpec: specBit.optional(),
  isBot: z.boolean(),
  botType: z.number().optional(),
  botTypeName: z.enum(['Unassigned', 'RNDbot', 'AddClass']).optional(),
});

// The success envelope of GET /api/v1/characters: {"data": [...], "meta": {...}}.
export const CharacterListSchema = z.object({
  data: z.array(CharacterCardSchema),
  meta: ListMetaSchema,
});

// A card is a single object: no meta, so no page and no sorting either.
export const CharacterDetailResponseSchema = z.object({ data: CharacterDetailSchema });

export type CharacterCard = z.infer<typeof CharacterCardSchema>;
export type ListMeta = z.infer<typeof ListMetaSchema>;
export type CharacterList = z.infer<typeof CharacterListSchema>;
export type PvPCounters = z.infer<typeof PvPCountersSchema>;
export type AchievementsSummary = z.infer<typeof AchievementsSummarySchema>;
export type GuildDetail = z.infer<typeof GuildDetailSchema>;
export type ArenaTeamCard = z.infer<typeof ArenaTeamCardSchema>;
export type BracketRating = z.infer<typeof BracketRatingSchema>;
export type ArenaCard = z.infer<typeof ArenaCardSchema>;
export type CharacterSkill = z.infer<typeof CharacterSkillSchema>;
export type TalentTree = z.infer<typeof TalentTreeSchema>;
export type TalentSpec = z.infer<typeof TalentSpecSchema>;
export type TalentsSummary = z.infer<typeof TalentsSummarySchema>;
export type CharacterDetail = z.infer<typeof CharacterDetailSchema>;
export type CharacterDetailResponse = z.infer<typeof CharacterDetailResponseSchema>;
