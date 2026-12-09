// The art of a character's identity, drawn from the client's MPQ export. Like
// class-colors.ts this is a table of constants plus pure functions: the answer's
// numbers (race, gender, class) name a file, the answer's words never do.
//
// The stems are keyed by code because the words of the answer are data: raceName
// and className are localized (a ruRU row reads «Покров…»-style names for items,
// and the catalog is the same kind of table), while the codes are the game's own
// enums the contract fixes. Only the level is read as a number: it picks the age
// band of the portrait.
import {
  FLAG_PIXELS,
  GENDER_MARK_PIXELS,
  ICON_PIXELS,
  factionFlagUrl,
  genderMarkUrl,
  wowIconUrl,
  type FlagSize,
  type GenderMark,
  type IconBox,
  type IconSize,
} from '../../shared/assets/icons';
import type { CharacterCard } from './dto';

// The portrait and the class emblem of a row are both drawn at the natural size
// of the `medium` export (36 px): small/tiny are too small to read a face or a
// class crest, large (56 px) would triple the height of a 50-row page.
export const IDENTITY_ICON_SIZE: IconSize = 'medium';
export const IDENTITY_FLAG_SIZE: FlagSize = 'medium';

// class.dbc ids, the same codes /catalog/classes sends (10 is not a class). The
// value is the last part of the file name, the lowercased dbc name: DeathKnight
// collapses to `deathknight`. The prefix the export puts in front of it lives in
// classIconStem.
export const CLASS_ICON_STEMS: Record<number, string> = {
  1: 'warrior',
  2: 'paladin',
  3: 'hunter',
  4: 'rogue',
  5: 'priest',
  6: 'deathknight',
  7: 'shaman',
  8: 'mage',
  9: 'warlock',
  11: 'druid',
};

// lang race ids, the same codes /catalog/races sends. The one stem that is not a
// lowercased name is the Forsen: the export labels their art `scourge` while the
// API answers `Undead`, so a lowercased raceName would ask for a file that does
// not exist.
export const RACE_AVATAR_STEMS: Record<number, string> = {
  1: 'human',
  2: 'orc',
  3: 'dwarf',
  4: 'nightelf',
  5: 'scourge',
  6: 'tauren',
  7: 'gnome',
  8: 'troll',
  10: 'bloodelf',
  11: 'draenei',
};

// The portrait of a character is drawn per level band: the export carries four
// pictures for every race/gender/class combination, and the client picks them at
// 60, 70 and 80. We keep those three cuts and put everything below 60 in the
// first one, because the export has no art for the vanilla bands either.
export const AVATAR_LEVEL_BANDS = [
  { min: 80, stem: '04' },
  { min: 70, stem: '03' },
  { min: 60, stem: '02' },
  { min: 1, stem: '01' },
] as const;

/** The band of a level: anything the answer does not place goes to the youngest. */
export function avatarLevelStem(level: number): string {
  return AVATAR_LEVEL_BANDS.find((band) => level >= band.min)?.stem ?? AVATAR_LEVEL_BANDS.at(-1)!.stem;
}

/** The `male`/`female` word of the file name; the API's gender code is 0/1. */
export function avatarGenderStem(gender: number): GenderMark | undefined {
  return gender === 0 ? 'male' : gender === 1 ? 'female' : undefined;
}

/**
 * The stem of the portrait: `chr_<race>_<gender>_<class>0N`. A race the export
 * has no art for (the set above is the WotLK roster — the list's `?race=` allows
 * codes up to 21), a class it does not know or an unknown gender answers
 * undefined, and the row keeps a blank frame instead of borrowing somebody
 * else's face. A pairing the game never had (a Tauren paladin) does produce a
 * stem: the file simply is not in the export, and the blank frame is drawn when
 * the picture fails to load.
 */
export function avatarStem(card: Pick<CharacterCard, 'race' | 'gender' | 'class' | 'level'>): string | undefined {
  const race = RACE_AVATAR_STEMS[card.race];
  const gender = avatarGenderStem(card.gender);
  const cls = CLASS_ICON_STEMS[card.class];
  if (!race || !gender || !cls) return undefined;
  return `chr_${race}_${gender}_${cls}${avatarLevelStem(card.level)}`;
}

/** The file name of the class crest: `class_<lowercased class name>`. */
export function classIconStem(classCode: number): string | undefined {
  const stem = CLASS_ICON_STEMS[classCode];
  return stem === undefined ? undefined : `class_${stem}`;
}

/** The picture of an identity stem, or nothing when there is no such stem. */
export function identityIconUrl(stem: string | undefined, size: IconSize = IDENTITY_ICON_SIZE): string | undefined {
  return stem === undefined ? undefined : wowIconUrl(stem, size);
}

/**
 * The banner of a faction and the box its file has. An unknown word answers
 * undefined: a flag we cannot name is not a reason to paint one of the two we
 * know.
 */
export function factionFlag(
  faction: string | undefined,
  size: FlagSize = IDENTITY_FLAG_SIZE,
): { src: string; box: IconBox } | undefined {
  if (faction === 'Alliance') return { src: factionFlagUrl('Alliance', size), box: FLAG_PIXELS[size].alliance };
  if (faction === 'Horde') return { src: factionFlagUrl('Horde', size), box: FLAG_PIXELS[size].horde };
  return undefined;
}

// --- the art of the filter bar -------------------------------------------------

// A filter paints a value, not a character, and its pictures live in a 24-pixel
// row above a 50-row table: `small` (18 px) is the largest size that keeps an
// option the height of its own text, and it is big enough to tell a troll from a
// tauren when two faces of the same race sit side by side. The row of a table
// stays at `medium` — the panel and the table answer different questions.
export const FILTER_ICON_SIZE: IconSize = 'small';
export const FILTER_FLAG_SIZE: FlagSize = 'small';

/** A picture of a filter: the file to draw and the box that file has. */
export interface FilterArt {
  src: string;
  pixels: IconBox;
}

/**
 * The two faces of a race, in the order the control shows them — the man first.
 * The export draws every race twice, so a race option says both at once and no
 * gender is implied by the picture. An NPC race (`?race=` allows codes up to 21)
 * has no art and answers an empty list.
 */
export function raceFilterArt(raceCode: number): FilterArt[] {
  const race = RACE_AVATAR_STEMS[raceCode];
  if (race === undefined) return [];
  return [`race_${race}_male`, `race_${race}_female`].map(exportFilterArt);
}

/** The crest of a class; an unknown code answers an empty list. */
export function classFilterArt(classCode: number): FilterArt[] {
  const stem = classIconStem(classCode);
  return stem === undefined ? [] : [exportFilterArt(stem)];
}

/**
 * The sign of a gender. A gender has no race to borrow a face from, so this is
 * the site's own mark rather than a file of the export — the only place where the
 * art of the list does not come out of an MPQ.
 */
export function genderFilterArt(genderCode: number): FilterArt[] {
  const mark = avatarGenderStem(genderCode);
  return mark === undefined ? [] : [{ src: genderMarkUrl(mark), pixels: GENDER_MARK_PIXELS }];
}

function exportFilterArt(stem: string): FilterArt {
  const side = ICON_PIXELS[FILTER_ICON_SIZE];
  return { src: wowIconUrl(stem, FILTER_ICON_SIZE), pixels: { width: side, height: side } };
}
