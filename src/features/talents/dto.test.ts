import { describe, expect, expectTypeOf, it } from 'vitest';
import characterTalentsEmpty from '../../test/fixtures/character-talents-empty.json';
import characterTalentsKeles from '../../test/fixtures/character-talents-keles.json';
import characterTalentsTatasia from '../../test/fixtures/character-talents-tatasia.json';
import talentTreesPaladin from '../../test/fixtures/talent-trees-paladin.json';
import talentTreesUnused from '../../test/fixtures/talent-trees-unused-class.json';
import type { components, paths } from '../../shared/api/schema';
import {
  CharacterTalentsSchema,
  CharacterTalentsResponseSchema,
  LearnedTalentSchema,
  TalentBuildSchema,
  TalentBuildTreeSchema,
  TalentNodeRankSchema,
  TalentNodeRequireSchema,
  TalentTreeNodeSchema,
  TalentTreeCatalogResponseSchema,
  TalentTreeCatalogSchema,
  SpellDataSchema,
  SpellEffectSchema,
  type CharacterTalents,
  type CharacterTalentsMeta,
  type CharacterTalentsResponse,
  type LearnedTalent,
  type SpellData,
  type SpellEffect,
  type TalentBuild,
  type TalentBuildTree,
  type TalentNodeRank,
  type TalentNodeRequire,
  type TalentTreeCatalog,
  type TalentTreeCatalogMeta,
  type TalentTreeCatalogResponse,
  type TalentTreeNode,
} from './dto';

// The five fixtures are live answers of the seeded database and of the aowow
// reference it carries: Keles (2507) with both builds and partially-learned
// ranks, Tatasia (id 2) with one 71-point build that never touches the Holy
// tree, Auction (2501) with no talent rows at all, the paladin reference (all
// three trees) and the empty list of class 10, which WotLK does not use.

describe('talent DTO types', () => {
  it('stay identical to the generated contract types', () => {
    expectTypeOf<CharacterTalents>().toEqualTypeOf<components['schemas']['CharacterTalents']>();
    expectTypeOf<CharacterTalentsMeta>().toEqualTypeOf<components['schemas']['CharacterTalentsMeta']>();
    expectTypeOf<TalentBuild>().toEqualTypeOf<components['schemas']['TalentBuild']>();
    expectTypeOf<TalentBuildTree>().toEqualTypeOf<components['schemas']['TalentBuildTree']>();
    expectTypeOf<LearnedTalent>().toEqualTypeOf<components['schemas']['LearnedTalent']>();
    expectTypeOf<TalentTreeCatalog>().toEqualTypeOf<components['schemas']['TalentTreeCatalog']>();
    // The reference answers carry the shared catalog meta, not a talent one.
    expectTypeOf<TalentTreeCatalogMeta>().toEqualTypeOf<components['schemas']['CatalogMeta']>();
    expectTypeOf<TalentTreeNode>().toEqualTypeOf<components['schemas']['TalentTreeNode']>();
    expectTypeOf<TalentNodeRequire>().toEqualTypeOf<components['schemas']['TalentNodeRequire']>();
    expectTypeOf<TalentNodeRank>().toEqualTypeOf<components['schemas']['TalentNodeRank']>();
    // The raw effect columns behind the tooltip codes (expand.ts).
    expectTypeOf<SpellEffect>().toEqualTypeOf<components['schemas']['SpellEffect']>();
    expectTypeOf<SpellData>().toEqualTypeOf<components['schemas']['SpellData']>();
    expectTypeOf<CharacterTalentsResponse>().toEqualTypeOf<
      paths['/api/v1/characters/by-name/{name}/talents']['get']['responses'][200]['content']['application/json']
    >();
    expectTypeOf<TalentTreeCatalogResponse>().toEqualTypeOf<
      paths['/api/v1/catalog/talent-trees']['get']['responses'][200]['content']['application/json']
    >();
  });
});

describe('talent DTO schemas', () => {
  it('accept the two builds of the character that has them', () => {
    const parsed = CharacterTalentsResponseSchema.parse(characterTalentsKeles);
    expect(parsed.data.class).toBe(2);
    expect(parsed.data.hasSecondBuild).toBe(true);
    expect(parsed.data.activeSpec).toBe(2);
    expect(parsed.data.specs.map((s) => s.spec)).toEqual([1, 2]);
    // The contract orders specs by spec, trees by tab; the model trusts that.
    for (const build of parsed.data.specs) {
      expect(build.trees.map((t) => t.tab)).toEqual([...build.trees.map((t) => t.tab)].sort());
    }
    expect(parsed.meta).toEqual({ locale: 'enUS' });
  });

  it('keeps partially learned talents as rank below maxRank', () => {
    const parsed = CharacterTalentsResponseSchema.parse(characterTalentsKeles);
    const learned = parsed.data.specs[1]!.trees.flatMap((t) => t.talents);
    // He stands in build 2, where Blessing of Might has one rank of five.
    expect(learned).toContainEqual({ talentId: 1407, spellId: 20101, rank: 1, maxRank: 5 });
  });

  it('drops the trees a one-build character spent no point in', () => {
    const parsed = CharacterTalentsResponseSchema.parse(characterTalentsTatasia);
    const build = parsed.data.specs[0]!;
    // 71 points sit in Protection (tab 1) and Retribution (tab 2); Holy is absent.
    expect(parsed.data.hasSecondBuild).toBe(false);
    expect(parsed.data.activeSpec).toBeUndefined();
    expect(build.trees.map((t) => [t.tab, t.points])).toEqual([
      [1, 53],
      [2, 18],
    ]);
  });

  it('accept an empty specs list as 200, not as an absent answer', () => {
    const parsed = CharacterTalentsSchema.parse(characterTalentsEmpty.data);
    expect(parsed.specs).toEqual([]);
    expect(parsed.hasSecondBuild).toBe(false);
    expect(parsed.characterName).toBe('Auction');
  });

  it('carry the grid, the ranks and the art stems of the reference', () => {
    const parsed = TalentTreeCatalogResponseSchema.parse(talentTreesPaladin);
    expect(parsed.meta).toEqual({ total: 3, locale: 'enUS' });
    // Ordered by tab; the paladin art stems are paladin_1..3 as 03-tree-art.sql says.
    expect(parsed.data.map((t) => [t.tab, t.name, t.image])).toEqual([
      [0, 'Holy', 'paladin_1'],
      [1, 'Protection', 'paladin_2'],
      [2, 'Retribution', 'paladin_3'],
    ]);
    for (const tree of parsed.data) {
      expect(tree.talents).toHaveLength(26);
      for (const node of tree.talents) {
        // The contract sends exactly maxRank rank texts, ordered from 1.
        expect(node.ranks).toHaveLength(node.maxRank);
        expect(node.ranks.map((r) => r.rank)).toEqual(node.ranks.map((_, i) => i + 1));
      }
    }
  });

  it('send the prerequisite that points outside the reference as a bare id', () => {
    // Known data gaps (openapi + 02-tree-catalog.sql): Sanctified Retribution
    // requires talent 1409, which the DBC never carried. The answer says so;
    // deciding what to draw is the model's job.
    const parsed = TalentTreeCatalogResponseSchema.parse(talentTreesPaladin);
    const retribution = parsed.data.find((t) => t.tab === 2)!;
    const sanctified = retribution.talents.find((n) => n.name === 'Sanctified Retribution')!;
    expect(sanctified.requires).toEqual([{ talentId: 1409, rank: 1 }]);
    expect(retribution.talents.some((n) => n.id === 1409)).toBe(false);
  });

  it('accept a class the reference has no trees for as an empty list', () => {
    const parsed = TalentTreeCatalogResponseSchema.parse(talentTreesUnused);
    expect(parsed.data).toEqual([]);
    expect(parsed.meta.total).toBe(0);
  });

  it('sends the spellData map closed over the tree it ships with', () => {
    // The map is the substitution data of the rank texts (openapi SpellDataMap):
    // every rank spell is a key, and every id a description names as $NNNN is a
    // key too — expand.ts may not need a second hop.
    const parsed = TalentTreeCatalogResponseSchema.parse(talentTreesPaladin);
    for (const tree of parsed.data) {
      for (const node of tree.talents) {
        for (const rank of node.ranks) {
          const spell = tree.spellData[String(rank.spellId)];
          expect(spell, `rank spell ${rank.spellId}`).toBeDefined();
          expect(spell?.effects).toHaveLength(3);
          for (const match of rank.description?.matchAll(/\$(\d{4,})[a-zA-Z]/g) ?? []) {
            expect(tree.spellData[match[1]!], `$${match[1]} of ${node.name}`).toBeDefined();
          }
        }
      }
    }
  });

  it('require the fields the contract marks required', () => {
    const tree = TalentTreeCatalogResponseSchema.parse(talentTreesPaladin).data[0]!;
    expect(TalentTreeCatalogSchema.safeParse(tree).success).toBe(true);
    expect(TalentTreeCatalogSchema.safeParse({ ...tree, image: undefined }).success).toBe(false);

    const node = structuredClone(tree.talents[0]);
    expect(TalentTreeNodeSchema.safeParse(node).success).toBe(true);
    expect(TalentTreeNodeSchema.safeParse({ ...node, row: undefined }).success).toBe(false);
    // A node's icon may be absent; its name and ranks may not.
    const noIcon = { ...node };
    delete noIcon.icon;
    expect(TalentTreeNodeSchema.safeParse(noIcon).success).toBe(true);

    expect(TalentNodeRankSchema.safeParse({ rank: 1, spellId: 20205 }).success).toBe(true);
    expect(TalentNodeRequireSchema.safeParse({ talentId: 1409, rank: 1 }).success).toBe(true);
    expect(LearnedTalentSchema.safeParse({ talentId: 1, rank: 1, maxRank: 5 }).success).toBe(false);

    // Spell rows: the radius columns are the only optional ones, and the three
    // effect slots always travel — an empty slot keeps its place with effectId 0.
    expect(
      SpellEffectSchema.safeParse({
        effectId: 6,
        auraId: 42,
        basePoints: 13,
        dieSides: 1,
        periodeMs: 0,
        miscValue: 0,
        miscValueB: 0,
        triggerSpellId: 0,
        chainTarget: 0,
      }).success,
    ).toBe(true);
    expect(SpellDataSchema.safeParse({ durationMs: 0, procChance: 100, procCharges: 0, effects: [] }).success).toBe(false);
    expect(TalentTreeCatalogSchema.safeParse({ ...tree, spellData: undefined }).success).toBe(false);

    const build = CharacterTalentsResponseSchema.parse(characterTalentsKeles).data.specs[0]!;
    expect(TalentBuildSchema.safeParse(build).success).toBe(true);
    expect(TalentBuildTreeSchema.safeParse(build.trees[0]).success).toBe(true);
    // spec is the 1/2 enum: a third build bit is not in the language.
    expect(TalentBuildSchema.safeParse({ ...build, spec: 3 }).success).toBe(false);
  });
});
