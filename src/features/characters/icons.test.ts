import { describe, expect, it } from 'vitest';
import { ICON_PIXELS } from '../../shared/assets/icons';
import {
  avatarLevelStem,
  avatarStem,
  classFilterArt,
  classIconStem,
  factionFlag,
  FILTER_FLAG_SIZE,
  FILTER_ICON_SIZE,
  genderFilterArt,
  IDENTITY_ICON_SIZE,
  identityIconUrl,
  raceFilterArt,
} from './icons';

// The art is keyed by the codes the API sends, and the codes are the game's own
// enums: these tests are the pin that keeps our tables honest about which file
// stands behind which number. The fixtures (src/test/fixtures/characters-all.json)
// are read as the same numbers the list renders.
describe('classIconStem', () => {
  it('names the crest of every class the catalog answers', () => {
    expect(classIconStem(1)).toBe('class_warrior');
    expect(classIconStem(6)).toBe('class_deathknight');
    expect(classIconStem(11)).toBe('class_druid');
  });

  it('has no crest for a code that is not a class', () => {
    // The catalog holds 10 classes and skips 10: the export has no class_10 either.
    expect(classIconStem(10)).toBeUndefined();
    expect(classIconStem(0)).toBeUndefined();
  });
});

describe('avatarLevelStem', () => {
  it('cuts the bands where the client cuts them', () => {
    expect(avatarLevelStem(1)).toBe('01');
    expect(avatarLevelStem(59)).toBe('01');
    expect(avatarLevelStem(60)).toBe('02');
    expect(avatarLevelStem(69)).toBe('02');
    expect(avatarLevelStem(70)).toBe('03');
    expect(avatarLevelStem(79)).toBe('03');
    expect(avatarLevelStem(80)).toBe('04');
  });
});

describe('avatarStem', () => {
  it('names the portrait of a row from its codes', () => {
    // The first fixture row: Tatasia, level 80, female Blood Elf paladin.
    expect(avatarStem({ race: 10, gender: 1, class: 2, level: 80 })).toBe(
      'chr_bloodelf_female_paladin04',
    );
    // Adnin: level 80, male Draenei shaman.
    expect(avatarStem({ race: 11, gender: 0, class: 7, level: 80 })).toBe(
      'chr_draenei_male_shaman04',
    );
    // A young character lands in the first band.
    expect(avatarStem({ race: 4, gender: 0, class: 5, level: 9 })).toBe(
      'chr_nightelf_male_priest01',
    );
  });

  it('calls the Forsen art by the name the export gives it', () => {
    // The API answers Undead (5); the files are chr_scourge_*. A lowercased
    // raceName would ask for chr_undead_*, which does not exist.
    expect(avatarStem({ race: 5, gender: 1, class: 9, level: 80 })).toBe(
      'chr_scourge_female_warlock04',
    );
  });

  it('draws a death knight in the portrait of its own race', () => {
    // The server sends the race the character was created as, and the picture
    // repeats that answer rather than the scourge art the export also holds.
    expect(avatarStem({ race: 2, gender: 0, class: 6, level: 80 })).toBe(
      'chr_orc_male_deathknight04',
    );
  });

  it('names no portrait for a value the export has no art for', () => {
    // ?race= allows codes up to 21, the WotLK export carries ten races.
    expect(avatarStem({ race: 12, gender: 0, class: 1, level: 80 })).toBeUndefined();
    expect(avatarStem({ race: 9, gender: 0, class: 1, level: 80 })).toBeUndefined();
    expect(avatarStem({ race: 1, gender: 0, class: 10, level: 80 })).toBeUndefined();
    expect(avatarStem({ race: 1, gender: 7, class: 1, level: 80 })).toBeUndefined();
  });
});

describe('identityIconUrl', () => {
  it('routes a whole file name through the medium column of the export', () => {
    expect(identityIconUrl('class_paladin')).toBe('/images/wow/icons/medium/class_paladin.jpg');
    expect(identityIconUrl('chr_human_male_warrior01', 'small')).toBe(
      '/images/wow/icons/small/chr_human_male_warrior01.jpg',
    );
    // The row draws the natural size of medium: 36 pixels.
    expect(IDENTITY_ICON_SIZE).toBe('medium');
  });

  it('has no path for a stem it could not name', () => {
    expect(identityIconUrl(undefined)).toBeUndefined();
  });
});

describe('factionFlag', () => {
  it('names the banner of the faction the answer sent', () => {
    const horde = factionFlag('Horde');
    expect(horde?.src).toBe('/images/Icon/flags/flag-horde-medium.png');
    expect(horde?.box).toEqual({ width: 16, height: 23 });
    expect(factionFlag('Alliance')?.src).toBe('/images/Icon/flags/flag-alliance-medium.png');
  });

  it('names no banner for a word that is not a faction', () => {
    expect(factionFlag(undefined)).toBeUndefined();
  });
});

describe('the art of the filter bar', () => {
  it('shows both faces of a race, the man first', () => {
    // The export draws every race twice; a race option says both at once.
    expect(raceFilterArt(10)).toEqual([
      { src: '/images/wow/icons/small/race_bloodelf_male.jpg', pixels: { width: 18, height: 18 } },
      { src: '/images/wow/icons/small/race_bloodelf_female.jpg', pixels: { width: 18, height: 18 } },
    ]);
  });

  it('keeps the Forsen under the name the export uses', () => {
    expect(raceFilterArt(5).map((art) => art.src)).toEqual([
      '/images/wow/icons/small/race_scourge_male.jpg',
      '/images/wow/icons/small/race_scourge_female.jpg',
    ]);
  });

  it('offers no race art for a code outside the export', () => {
    // /catalog/races lists ten playable races; ?race= accepts up to 21.
    expect(raceFilterArt(9)).toEqual([]);
    expect(raceFilterArt(0)).toEqual([]);
  });

  it('shows the crest of a class', () => {
    expect(classFilterArt(6)).toEqual([
      { src: '/images/wow/icons/small/class_deathknight.jpg', pixels: { width: 18, height: 18 } },
    ]);
    expect(classFilterArt(10)).toEqual([]);
  });

  it('shows the site mark of a gender, not a face', () => {
    expect(genderFilterArt(0)).toEqual([
      { src: '/images/icons/male.png', pixels: { width: 16, height: 16 } },
    ]);
    expect(genderFilterArt(1).at(0)?.src).toBe('/images/icons/female.png');
    expect(genderFilterArt(2)).toEqual([]);
  });

  it('paints the filters one step smaller than a table row', () => {
    // An option row is the height of its text; 36 px would double the panel.
    expect(FILTER_ICON_SIZE).toBe('small');
    expect(ICON_PIXELS[FILTER_ICON_SIZE]).toBe(18);
    // The segment borrows the small banner: 13×16 for Alliance, 11×16 for Horde.
    expect(FILTER_FLAG_SIZE).toBe('small');
    expect(factionFlag('Alliance', FILTER_FLAG_SIZE)?.box).toEqual({ width: 13, height: 16 });
    expect(factionFlag('Horde', FILTER_FLAG_SIZE)?.src).toBe(
      '/images/Icon/flags/flag-horde-small.png',
    );
  });
});
