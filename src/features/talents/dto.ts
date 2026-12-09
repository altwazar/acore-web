import { z } from 'zod';

// zod mirrors of the talent components of the contract (CharacterTalents and
// TalentTreeCatalog families in openapi.yaml). src/shared/api/schema.d.ts is
// generated from the same contract; dto.test.ts pins these schemas to it with
// expectTypeOf so drift fails typecheck.

// The bit of character_talent.specMask — the only stable id a build has, the
// database holds no build names (acore-api discovery/endpoint/api/v1/characters/03-spec.sql).
// Same enum the card's talents block spells out in characters/dto.ts.
const specBit = z.union([z.literal(1), z.literal(2)]);

// The three trees of a class, the same tab numbers the card and the build use.
const treeTab = z.union([z.literal(0), z.literal(1), z.literal(2)]);

// --- what the character learned: GET /characters/by-name/{name}/talents ---

// One learned talent. A row of character_talent is the talent bought up to its
// highest rank: rank is what is learned, maxRank the talent's ceiling, and the
// points it costs equal the learned rank.
export const LearnedTalentSchema = z.object({
  // aowow_talents.id — the key joining the two talent answers.
  talentId: z.number(),
  // character_talent.spell, the spell of the learned rank.
  spellId: z.number(),
  rank: z.number(),
  maxRank: z.number(),
});

// One tree of one build. Empty trees are absent from the answer, so a tree
// this list does not name is a tree the build spent no point in.
export const TalentBuildTreeSchema = z.object({
  tab: treeTab,
  points: z.number(),
  talents: z.array(LearnedTalentSchema),
});

// One build: the same spec numbering as the card's talents block. The active
// flag repeats activeSpec per build; the page may read either.
export const TalentBuildSchema = z.object({
  spec: specBit,
  active: z.boolean(),
  // Sum of aowow_talents.rank of the build's rows — equal to the card's figure.
  points: z.number(),
  trees: z.array(TalentBuildTreeSchema),
});

export const CharacterTalentsSchema = z.object({
  characterId: z.number(),
  characterName: z.string(),
  // The class code also selects the trees to draw: they are asked from
  // /catalog/talent-trees with it.
  class: z.number(),
  className: z.string().optional(),
  hasSecondBuild: z.boolean(),
  // Absent for a character with a single talent group, as in the card.
  activeSpec: specBit.optional(),
  // Empty for a character with no talent rows; a build that spent no point
  // anywhere is dropped from the list even when it is unlocked.
  specs: z.array(TalentBuildSchema),
});

// The texts of talents are enUS-only on this server: the locale is echoed but
// selects nothing (Known data gaps), so it travels in no query key.
export const CharacterTalentsMetaSchema = z.object({
  locale: z.string(),
});

export const CharacterTalentsResponseSchema = z.object({
  data: CharacterTalentsSchema,
  meta: CharacterTalentsMetaSchema,
});

// --- the reference: GET /catalog/talent-trees ---

// One rank of a talent. The name and the icon belong to the node, not to the
// rank; the description is a tooltip template with the substitution codes
// ($s1%) left unresolved — the numbers are not in the database.
export const TalentNodeRankSchema = z.object({
  rank: z.number(),
  spellId: z.number(),
  description: z.string().optional(),
});

// A prerequisite: the node and how many of its ranks it wants. A target may be
// missing from the reference itself (Known data gaps: 1756→1409, 1993→1994).
export const TalentNodeRequireSchema = z.object({
  talentId: z.number(),
  rank: z.number(),
});

// One talent node at its grid position; the answers order nodes by (row, col).
export const TalentTreeNodeSchema = z.object({
  // aowow_talents.id — the key of LearnedTalent.talentId.
  id: z.number(),
  name: z.string(),
  // Icon file name without extension; the frontend builds the path.
  icon: z.string().optional(),
  row: z.number(),
  col: z.number(),
  maxRank: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(5)]),
  requires: z.array(TalentNodeRequireSchema).optional(),
  // Exactly maxRank entries, ordered from rank 1.
  ranks: z.array(TalentNodeRankSchema),
});

// Raw Spell.dbc columns of one spell, the substitution data behind the rank
// tooltip templates (openapi schema SpellData; measurements in acore-api
// discovery/endpoint/api/v1/talents/05-spelldata.sql). Values are stored with
// the client's offsets not applied — expand.ts applies them.
export const SpellEffectSchema = z.object({
  // dbc effect1Id..effect3Id; 0 marks an empty slot, which still holds its place.
  effectId: z.number(),
  auraId: z.number(),
  // The stored magnitude: the printed one is basePoints + 1, same sign.
  basePoints: z.number(),
  // More than 1 — the value varies: the tooltip prints basePoints + 1 .. basePoints + dieSides.
  dieSides: z.number(),
  // Milliseconds, code $tN.
  periodeMs: z.number(),
  // Effect misc values; the $mN family reads basePoints, see expand.ts — these
  // two travel per the contract but the page uses neither.
  miscValue: z.number(),
  miscValueB: z.number(),
  triggerSpellId: z.number(),
  // Yards, code $aN; absent when the effect has no radius, radiusMaxYards only
  // when max differs from min.
  radiusYards: z.number().optional(),
  radiusMaxYards: z.number().optional(),
  chainTarget: z.number(),
});

export const SpellDataSchema = z.object({
  // dbc_spellduration.baseTime in milliseconds, no offset; 0 for an instant
  // spell, 2147483647 the client's "until cancelled", negative for debuff timers.
  durationMs: z.number(),
  // Code $h; the printed chance is procChance + 1, 101 is the client's "100%".
  procChance: z.number(),
  procCharges: z.number(),
  // effect1..effect3 in fixed order, $sN is slot N whatever the sentence says.
  effects: z.array(SpellEffectSchema).length(3),
});

// Key: spell id as a decimal string. The map is closed over the tree: rank
// spells plus every id the descriptions name as $NNNN (one hop).
export type SpellDataMap = Record<string, SpellData>;

// One class tree: the grid, the node list, the stems of the art files and the
// substitution data for the rank texts.
export const TalentTreeCatalogSchema = z.object({
  treeId: z.number(),
  class: z.number(),
  className: z.string().optional(),
  tab: treeTab,
  // Tree name and icon are data (enUS-only) and print as sent.
  name: z.string(),
  icon: z.string(),
  // Stem of backgrounds/<image>.jpg, icons/<image>.jpg and trees/<image>.gif;
  // the frontend builds the paths (acore-api discovery/.../talents/03-tree-art.sql).
  image: z.string(),
  talents: z.array(TalentTreeNodeSchema),
  spellData: z.record(z.string(), SpellDataSchema),
});

export const TalentTreeCatalogMetaSchema = z.object({
  total: z.number(),
  locale: z.string(),
});

export const TalentTreeCatalogResponseSchema = z.object({
  data: z.array(TalentTreeCatalogSchema),
  meta: TalentTreeCatalogMetaSchema,
});

export type LearnedTalent = z.infer<typeof LearnedTalentSchema>;
export type TalentBuildTree = z.infer<typeof TalentBuildTreeSchema>;
export type TalentBuild = z.infer<typeof TalentBuildSchema>;
export type CharacterTalents = z.infer<typeof CharacterTalentsSchema>;
export type CharacterTalentsMeta = z.infer<typeof CharacterTalentsMetaSchema>;
export type CharacterTalentsResponse = z.infer<typeof CharacterTalentsResponseSchema>;
export type TalentNodeRank = z.infer<typeof TalentNodeRankSchema>;
export type TalentNodeRequire = z.infer<typeof TalentNodeRequireSchema>;
export type TalentTreeNode = z.infer<typeof TalentTreeNodeSchema>;
export type SpellEffect = z.infer<typeof SpellEffectSchema>;
export type SpellData = z.infer<typeof SpellDataSchema>;
export type TalentTreeCatalog = z.infer<typeof TalentTreeCatalogSchema>;
export type TalentTreeCatalogMeta = z.infer<typeof TalentTreeCatalogMetaSchema>;
export type TalentTreeCatalogResponse = z.infer<typeof TalentTreeCatalogResponseSchema>;
