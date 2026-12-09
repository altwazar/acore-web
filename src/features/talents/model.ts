import type {
  CharacterTalents,
  LearnedTalent,
  TalentBuild,
  TalentNodeRank,
  TalentTreeCatalog,
  TalentTreeNode,
} from './dto';
import { TALENT_SPEC_BITS, type TalentSpecBit } from '../characters/dto';
import { formatNumber } from '../../shared/format/numbers';
import { format, type Locale } from '../../shared/i18n';
import { wowIconUrl } from '../../shared/assets/icons';
import type { SubstitutionFormat } from './expand';

// --- the grid the art is drawn for ---------------------------------------
//
// The tree art was made for the client's talent window: the backdrop
// backgrounds/<image>.jpg is 204×554 pixels, which is 4 columns and 11 rows of
// 50-pixel cells with a 2-pixel margin (the reference confirms the ceiling:
// no class node sits past row 10 or column 3). Each node is the medium spell
// icon, 36 pixels, centered in its cell. The numbers come from the same
// geometry aowow's TalentCalc uses (static/js/TalentCalc.js, static/css/talentcalc.css).
export const TREE_WIDTH = 204;
export const TREE_HEIGHT = 554;
export const CELL = 50;
export const TABLE_MARGIN = 2;
export const NODE_ICON = 36;

/** Left edge of the node at this column, inside the 204×554 backdrop. */
export function nodeLeft(col: number): number {
  return TABLE_MARGIN + col * CELL + (CELL - NODE_ICON) / 2;
}

/** Top edge of the node at this row, inside the 204×554 backdrop. */
export function nodeTop(row: number): number {
  return TABLE_MARGIN + row * CELL + (CELL - NODE_ICON) / 2;
}

/** Center of the cell, where the prerequisite lines start and end. */
export function cellCenter(row: number, col: number): { x: number; y: number } {
  return { x: TABLE_MARGIN + col * CELL + CELL / 2, y: TABLE_MARGIN + row * CELL + CELL / 2 };
}

// Spell icons live in the MPQ export the deployment mounts under /images/, the
// same rule as the gear icons (acore-api discovery/.../talents/03-tree-art.sql
// checked every talent icon against the tree). Medium is the size the 50-pixel
// cell was drawn for.
export function spellIconUrl(icon: string): string {
  return wowIconUrl(icon, 'medium');
}

/** The backdrop of a tree, from the `image` stem the reference sends. */
export function treeBackgroundUrl(image: string): string {
  return `/images/wow/talents/backgrounds/${image}.jpg`;
}

/** The 23×23 emblem of a tree, shown next to its name. */
export function treeEmblemUrl(image: string): string {
  return `/images/wow/talents/trees/${image}.gif`;
}

// --- joining the two answers ----------------------------------------------

/**
 * Builds to offer, in bit order. A build that spent no point anywhere is
 * dropped from the answer (the contract says so), so an unlocked second build
 * is added back as a build of zero points — showing it empty is the
 * character's state, exactly as the card's panel does it.
 */
export function buildsToOffer(talents: CharacterTalents): TalentBuild[] {
  const returned = [...talents.specs].sort((left, right) => left.spec - right.spec);
  if (!talents.hasSecondBuild) return returned;
  return TALENT_SPEC_BITS.map(
    (bit) =>
      returned.find((build) => build.spec === bit) ?? {
        spec: bit,
        active: false,
        points: 0,
        trees: [],
      },
  );
}

/** The build the character stands in, when the answer named one. */
export function activeBuildOf(talents: CharacterTalents): TalentSpecBit | undefined {
  return talents.activeSpec;
}

/** One node of the reference plus what this build learned on it, if anything. */
export interface TalentNodeView {
  node: TalentTreeNode;
  learned: LearnedTalent | undefined;
}

/**
 * The reference nodes of one tree, each carrying this build's learned row (or
 * nothing). The join key is aowow_talents.id; a learned id the reference does
 * not describe is not invented onto the grid — unmatchedTalents collects it.
 */
export function joinTree(tree: TalentTreeCatalog, build: TalentBuild | undefined): TalentNodeView[] {
  const learned = new Map<number, LearnedTalent>();
  for (const t of build?.trees ?? []) {
    if (t.tab === tree.tab) for (const row of t.talents) learned.set(row.talentId, row);
  }
  return tree.talents.map((node) => ({ node, learned: learned.get(node.id) }));
}

/** Points this build spent in this tree; a tree the answer skips holds none. */
export function treePoints(build: TalentBuild | undefined, tab: number): number {
  return build?.trees.find((tree) => tree.tab === tab)?.points ?? 0;
}

/**
 * Prerequisite lines of one tree: a node and the node it wants below it.
 * A reference pointing at an id this tree does not contain (the contract's
 * known gaps, 1756→1409 and 1993→1994) cannot be drawn and is skipped — the
 * node itself still renders, only its line is missing.
 */
export function connectionLines(
  tree: TalentTreeCatalog,
): { from: TalentTreeNode; to: TalentTreeNode }[] {
  const byId = new Map(tree.talents.map((node) => [node.id, node]));
  const lines: { from: TalentTreeNode; to: TalentTreeNode }[] = [];
  for (const node of tree.talents) {
    for (const req of node.requires ?? []) {
      const from = byId.get(req.talentId);
      if (from) lines.push({ from, to: node });
    }
  }
  return lines;
}

/**
 * Learned rows the class reference does not describe. The seed has none — the
 * roster rows always resolve into dbc_talent — but a stale cache or a future
 * data drift must not silently drop points from the picture, so the page can
 * state these ids as numbers.
 */
export function unmatchedTalents(
  build: TalentBuild | undefined,
  trees: TalentTreeCatalog[],
): LearnedTalent[] {
  const described = new Set(trees.flatMap((tree) => tree.talents.map((node) => node.id)));
  return (build?.trees ?? []).flatMap((tree) => tree.talents).filter((row) => !described.has(row.talentId));
}

/**
 * The specialization of a build: the tree it spent the most points in, ties to
 * the lower tab — the same rule as characters/model.ts dominantTree, here
 * named by the reference. A build with no points has none to name.
 */
export function specializationTree(
  build: TalentBuild | undefined,
  trees: TalentTreeCatalog[],
): TalentTreeCatalog | undefined {
  if (!build) return undefined;
  let best: { tab: number; points: number } | undefined;
  for (const tree of build.trees) {
    if (
      tree.points > 0 &&
      (!best || tree.points > best.points || (tree.points === best.points && tree.tab < best.tab))
    ) {
      best = { tab: tree.tab, points: tree.points };
    }
  }
  return trees.find((tree) => tree.tab === best?.tab);
}

/**
 * Which rank's tooltip to show: what the build learned, or rank 1 for a node
 * nothing was spent on (the rank the next click would take). A learned rank
 * past the reference's list is clamped to the last one rather than crashing.
 * The contract promises exactly maxRank ranks, so undefined only guards a
 * reference row that lost its list.
 */
export function tooltipRank(
  node: TalentTreeNode,
  learned: LearnedTalent | undefined,
): TalentNodeRank | undefined {
  const wanted = learned?.rank ?? 1;
  const index = Math.min(Math.max(wanted, 1), node.ranks.length) - 1;
  return node.ranks[index] ?? node.ranks[node.ranks.length - 1];
}

/**
 * The number/time renderers expand.ts needs for one tooltip. Numbers get the
 * grouping of the page locale (they are database values, only grouped); the
 * unit words of `$d` and the join of a spread are the few words the page owns.
 */
export function spellTooltipFormat(
  words: {
    range: string;
    units: { seconds: string; minutes: string; milliseconds: string };
  },
  locale: Locale,
): SubstitutionFormat {
  const number = (value: number) => formatNumber(value, locale);
  return {
    number,
    range: (min, max) => format(words.range, { from: min, to: max }),
    duration: (seconds) => {
      if (seconds < 1) return `${number(Math.round(seconds * 1000))} ${words.units.milliseconds}`;
      if (seconds % 60 === 0) return `${number(seconds / 60)} ${words.units.minutes}`;
      return `${number(seconds)} ${words.units.seconds}`;
    },
  };
}
