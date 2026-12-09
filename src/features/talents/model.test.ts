import { describe, expect, it } from 'vitest';
import characterTalentsEmpty from '../../test/fixtures/character-talents-empty.json';
import characterTalentsKeles from '../../test/fixtures/character-talents-keles.json';
import characterTalentsTatasia from '../../test/fixtures/character-talents-tatasia.json';
import talentTreesPaladin from '../../test/fixtures/talent-trees-paladin.json';
import { messagesByLocale } from '../../shared/i18n';
import { CharacterTalentsSchema, TalentTreeCatalogResponseSchema } from './dto';
import {
  buildsToOffer,
  cellCenter,
  connectionLines,
  joinTree,
  nodeLeft,
  nodeTop,
  specializationTree,
  spellIconUrl,
  spellTooltipFormat,
  tooltipRank,
  treeBackgroundUrl,
  treeEmblemUrl,
  treePoints,
  unmatchedTalents,
} from './model';

const keles = CharacterTalentsSchema.parse(characterTalentsKeles.data);
const tatasia = CharacterTalentsSchema.parse(characterTalentsTatasia.data);
const auction = CharacterTalentsSchema.parse(characterTalentsEmpty.data);
const paladin = TalentTreeCatalogResponseSchema.parse(talentTreesPaladin).data;
const holy = paladin.find((tree) => tree.tab === 0)!;
const protection = paladin.find((tree) => tree.tab === 1)!;

describe('talent grid geometry', () => {
  it('centers every node of the reference inside the backdrop', () => {
    // The backdrop is 204×554: 4 columns and 11 rows of 50-pixel cells with a
    // 2-pixel margin. No class node sits past column 3 or row 10, and the
    // 36-pixel icon must not cross the picture.
    expect(nodeLeft(0)).toBe(9);
    expect(nodeTop(0)).toBe(9);
    expect(nodeLeft(3) + 36).toBeLessThanOrEqual(204);
    expect(nodeTop(10) + 36).toBeLessThanOrEqual(554);
    for (const tree of paladin) {
      for (const node of tree.talents) {
        expect(nodeLeft(node.col)).toBeGreaterThanOrEqual(0);
        expect(nodeTop(node.row)).toBeLessThanOrEqual(554 - 36);
      }
    }
  });

  it('builds the static paths from the stems the reference sends', () => {
    expect(spellIconUrl('spell_holy_holybolt')).toBe('/images/wow/icons/medium/spell_holy_holybolt.jpg');
    expect(treeBackgroundUrl('paladin_1')).toBe('/images/wow/talents/backgrounds/paladin_1.jpg');
    expect(treeEmblemUrl('paladin_3')).toBe('/images/wow/talents/trees/paladin_3.gif');
    expect(cellCenter(0, 0)).toEqual({ x: 27, y: 27 });
  });
});

describe('buildsToOffer', () => {
  it('adds the unlocked empty build back as a build of zero points', () => {
    // Keles answers two builds that both hold points; a stitched hasSecondBuild
    // on the one-build shape must still offer build 2, empty.
    const oneBuildWithSecond = { ...tatasia, hasSecondBuild: true };
    const builds = buildsToOffer(oneBuildWithSecond);
    expect(builds.map((b) => [b.spec, b.points])).toEqual([
      [1, 71],
      [2, 0],
    ]);
    expect(builds[1]!.trees).toEqual([]);
    expect(builds[1]!.active).toBe(false);
  });

  it('offers what the answer carries when only one build exists', () => {
    expect(buildsToOffer(tatasia).map((b) => b.spec)).toEqual([1]);
    expect(buildsToOffer(keles).map((b) => [b.spec, b.points])).toEqual([
      [1, 28],
      [2, 13],
    ]);
    expect(buildsToOffer(auction)).toEqual([]);
  });
});

describe('joining the two answers', () => {
  it('attaches the learned rank to the reference node by talentId', () => {
    // Keles build 2 spent 10 points in Holy: Spiritual Focus is rank 5 of 5.
    const build = buildsToOffer(keles).find((b) => b.spec === 2)!;
    const views = joinTree(holy, build);
    expect(views).toHaveLength(26);
    const focus = views.find((v) => v.node.id === 1432)!;
    expect(focus.learned).toMatchObject({ rank: 5, maxRank: 5 });
    // A node the build never touched is on the grid, unlearned.
    const untouched = views.find((v) => v.node.id === 1449)!;
    expect(untouched.learned).toBeUndefined();
  });

  it('keeps a tree the build skipped entirely unlearned', () => {
    const build = buildsToOffer(tatasia)[0];
    // 71 points sit in tabs 1 and 2; the answer has no Holy row at all.
    expect(joinTree(holy, build).every((v) => v.learned === undefined)).toBe(true);
  });

  it('reports the points of every tree, zero for the ones the answer skips', () => {
    const build = buildsToOffer(keles).find((b) => b.spec === 1)!;
    expect(treePoints(build, 0)).toBe(7);
    expect(treePoints(build, 2)).toBe(16);
    const empty = buildsToOffer(keles).find((b) => b.spec === 2)!;
    expect(treePoints(buildsToOffer(auction)[0], 0)).toBe(0);
    expect(treePoints(undefined, 1)).toBe(0);
    expect(empty.points).toBe(13);
  });

  it('collects learned rows the class reference does not describe', () => {
    // The seed resolves every roster row into dbc_talent; a stale pair must
    // still be stated rather than dropped from the picture.
    const clean = buildsToOffer(keles)[0]!;
    expect(unmatchedTalents(clean, paladin)).toEqual([]);
    const drifted = structuredClone(clean);
    drifted.trees[0]!.talents.push({ talentId: 999999, spellId: 1, rank: 2, maxRank: 3 });
    expect(unmatchedTalents(drifted, paladin)).toEqual([
      { talentId: 999999, spellId: 1, rank: 2, maxRank: 3 },
    ]);
  });
});

describe('connectionLines', () => {
  it('draws every prerequisite whose endpoints the tree contains', () => {
    // Real links are kept, inside the tree, and end at the node that wants them.
    const lines = connectionLines(holy);
    expect(lines.length).toBeGreaterThan(0);
    const ids = new Set(holy.talents.map((n) => n.id));
    expect(lines.every((l) => ids.has(l.from.id) && ids.has(l.to.id))).toBe(true);
    // Protection has no dangling reference at all: its lines equal its prerequisites.
    const protectionLines = connectionLines(protection);
    const wanted = protection.talents.reduce((sum, n) => sum + (n.requires?.length ?? 0), 0);
    expect(protectionLines).toHaveLength(wanted);
  });

  it('skips the prerequisite the reference cannot resolve, keeping the node', () => {
    // Known data gap (openapi + 02-tree-catalog.sql): Sanctified Retribution
    // (1756, Retribution) requires talent 1409, which the DBC never carried.
    const retribution = paladin.find((tree) => tree.tab === 2)!;
    const lines = connectionLines(retribution);
    expect(lines.some((line) => line.to.id === 1756)).toBe(false);
    // Every other prerequisite of the tree is drawn.
    const wanted = retribution.talents.reduce(
      (sum, n) => sum + (n.requires?.filter((r) => r.talentId !== 1409).length ?? 0),
      0,
    );
    expect(lines).toHaveLength(wanted);
  });
});

describe('specializationTree', () => {
  it('names the tree with most points, ties to the lower tab', () => {
    const build1 = buildsToOffer(keles).find((b) => b.spec === 1)!;
    // 28 points: 16 of them in Retribution (tab 2).
    expect(specializationTree(build1, paladin)?.name).toBe('Retribution');
    const build2 = buildsToOffer(keles).find((b) => b.spec === 2)!;
    expect(specializationTree(build2, paladin)?.name).toBe('Holy');
    expect(specializationTree(buildsToOffer(auction)[0], paladin)).toBeUndefined();
    expect(specializationTree(undefined, paladin)).toBeUndefined();
    // Tie: the earlier tab wins, the same rule as the card's dominantTree.
    const tied = { spec: 1 as const, active: false, points: 6, trees: [
      { tab: 2 as const, points: 3, talents: [] },
      { tab: 1 as const, points: 3, talents: [] },
    ] };
    expect(specializationTree(tied, paladin)?.name).toBe('Protection');
  });
});

describe('tooltipRank', () => {
  const node = holy.talents.find((n) => n.id === 1432)!; // Spiritual Focus, 5 ranks
  it('shows what the build learned, and rank 1 when nothing was', () => {
    expect(tooltipRank(node, { talentId: 1432, spellId: 20208, rank: 5, maxRank: 5 })?.rank).toBe(5);
    expect(tooltipRank(node, { talentId: 1432, spellId: 20206, rank: 2, maxRank: 5 })?.rank).toBe(2);
    expect(tooltipRank(node, undefined)?.rank).toBe(1);
  });

  it('clamps a rank the reference does not list to the last one', () => {
    expect(tooltipRank(node, { talentId: 1432, spellId: 0, rank: 9, maxRank: 9 })?.rank).toBe(5);
  });

  it('gives up gracefully when the reference row lost its rank list', () => {
    expect(tooltipRank({ ...node, ranks: [] }, undefined)).toBeUndefined();
  });
});

describe('spellTooltipFormat', () => {
  const words = messagesByLocale.enUS;
  const en = spellTooltipFormat(
    { range: words.character.talentTree.range, units: words.common.units },
    'enUS',
  );

  it('groups numbers the way the page groups them everywhere else', () => {
    expect(en.number(1200)).toBe('1,200');
    expect(en.number(66.67)).toBe('66.67');
  });

  it('joins a varying value with the message tree phrase', () => {
    expect(en.range('263', '325')).toBe('263 to 325');
    const ruWords = messagesByLocale.ruRU;
    const ru = spellTooltipFormat(
      { range: ruWords.character.talentTree.range, units: ruWords.common.units },
      'ruRU',
    );
    expect(ru.range('263', '325')).toBe('от 263 до 325');
  });

  it('renders $d times with a unit word, milliseconds below a second', () => {
    expect(en.duration(15)).toBe('15 s');
    expect(en.duration(90)).toBe('90 s');
    expect(en.duration(600)).toBe('10 m');
    expect(en.duration(0.5)).toBe('500 ms');
  });
});
