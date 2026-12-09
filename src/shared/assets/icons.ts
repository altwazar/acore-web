// Where the client's art lives, and how its files are named. The API sends only
// file stems (an item icon, a spell icon, the image of a talent tree); the path
// is ours to build, and the files come from the MPQ export the deployment mounts
// under /images/ (see AGENTS.md — static/ is not in the repository, so a missing
// file is the normal state of a checkout, not an error).

// The four sizes the export carries. They are not interchangeable beyond scale:
// `tiny` is a GIF while the other three are JPEGs, so the extension belongs to
// the size rather than to the kind of art.
export const ICON_SIZES = ['tiny', 'small', 'medium', 'large'] as const;
export type IconSize = (typeof ICON_SIZES)[number];

// The natural size of every icon of this export, keyed by the directory holding
// it. A component sizes its picture with these numbers instead of guessing, so
// the browser reserves the box before the file arrives (or fails to).
export const ICON_PIXELS: Record<IconSize, number> = { tiny: 15, small: 18, medium: 36, large: 56 };

/** The picture of one icon stem at one size of the export. */
export function wowIconUrl(icon: string, size: IconSize): string {
  return `/images/wow/icons/${size}/${icon}.${extensionOf(size)}`;
}

function extensionOf(size: IconSize): string {
  return size === 'tiny' ? 'gif' : 'jpg';
}

// --- faction flags ------------------------------------------------------------

// Faction art is not part of the MPQ export: the flags were drawn for the site,
// they keep their own sizes (13×16/16×23/25×35 for Alliance, 11×16/16×23/25×35
// for Horde), and only the three sizes below exist. The directory is mixed-case
// on purpose — the deployment serves the export as it was unpacked, so a path
// has to match the file name on disk exactly.
export const FLAG_SIZES = ['small', 'medium', 'large'] as const;
export type FlagSize = (typeof FLAG_SIZES)[number];

// The natural size of each banner, so the box a row reserves matches the file:
// the two flags of one size differ by a pixel of width (the horde banner is the
// narrower of the pair).
export interface IconBox {
  width: number;
  height: number;
}

export const FLAG_PIXELS: Record<FlagSize, { alliance: IconBox; horde: IconBox }> = {
  small: { alliance: { width: 13, height: 16 }, horde: { width: 11, height: 16 } },
  medium: { alliance: { width: 16, height: 23 }, horde: { width: 16, height: 23 } },
  large: { alliance: { width: 25, height: 35 }, horde: { width: 25, height: 35 } },
};

/** The banner of a faction, `alliance` or `horde`. */
export function factionFlagUrl(faction: string, size: FlagSize): string {
  return `/images/Icon/flags/flag-${faction.toLowerCase()}-${size}.png`;
}

// --- gender marks -------------------------------------------------------------

// The other piece of site art. The MPQ export draws a face for every race and
// gender, but no abstract male/female sign, and a filter for gender has no race
// to borrow a face from — so the two marks below are the site's own. There is one
// size of each, which is why this is a box rather than a table of sizes.
export const GENDER_MARKS = ['male', 'female'] as const;
export type GenderMark = (typeof GENDER_MARKS)[number];

export const GENDER_MARK_PIXELS: IconBox = { width: 16, height: 16 };

/** The mark of a gender. */
export function genderMarkUrl(mark: GenderMark): string {
  return `/images/icons/${mark}.png`;
}
