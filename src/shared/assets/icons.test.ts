import { describe, expect, it } from 'vitest';
import {
  FLAG_PIXELS,
  FLAG_SIZES,
  GENDER_MARK_PIXELS,
  GENDER_MARKS,
  ICON_PIXELS,
  ICON_SIZES,
  factionFlagUrl,
  genderMarkUrl,
  wowIconUrl,
} from './icons';

// The rules of the MPQ export the deployment mounts under /images/, plus the
// faction banners drawn for the site. These paths are the whole contract between
// our markup and the user's copy of the art, so they are pinned here.
describe('wowIconUrl', () => {
  it('builds the path of every size of the export', () => {
    expect(wowIconUrl('spell_holy_holybolt', 'large')).toBe(
      '/images/wow/icons/large/spell_holy_holybolt.jpg',
    );
    expect(wowIconUrl('spell_holy_holybolt', 'medium')).toBe(
      '/images/wow/icons/medium/spell_holy_holybolt.jpg',
    );
    expect(wowIconUrl('spell_holy_holybolt', 'small')).toBe(
      '/images/wow/icons/small/spell_holy_holybolt.jpg',
    );
  });

  it('asks for a gif only in tiny', () => {
    // The tiny column of the export is a GIF; the other three are JPEGs, so a
    // path built with the wrong extension is a 404 rather than an icon.
    expect(wowIconUrl('class_warrior', 'tiny')).toBe('/images/wow/icons/tiny/class_warrior.gif');
    for (const size of ICON_SIZES.filter((s) => s !== 'tiny')) {
      expect(wowIconUrl('class_warrior', size)).toMatch(/\.jpg$/);
    }
  });

  it('names the natural size of each column', () => {
    // The numbers come from the export itself: 15/18/36/56 pixels square.
    expect(ICON_SIZES.map((size) => ICON_PIXELS[size])).toEqual([15, 18, 36, 56]);
  });
});

describe('factionFlagUrl', () => {
  it('points at the banner of the named faction', () => {
    // The directory is mixed-case on disk, and the faction word arrives from the
    // API capitalized: the path lowercases it and keeps the rest of the name.
    expect(factionFlagUrl('Alliance', 'medium')).toBe('/images/Icon/flags/flag-alliance-medium.png');
    expect(factionFlagUrl('Horde', 'large')).toBe('/images/Icon/flags/flag-horde-large.png');
  });

  it('knows the box of every banner it can name', () => {
    expect(FLAG_SIZES.map((size) => FLAG_PIXELS[size].alliance)).toEqual([
      { width: 13, height: 16 },
      { width: 16, height: 23 },
      { width: 25, height: 35 },
    ]);
    // Only the small pair is not square-equal: the horde banner is a pixel narrower.
    expect(FLAG_PIXELS.small.horde).toEqual({ width: 11, height: 16 });
  });
});

describe('genderMarkUrl', () => {
  it('points at the site art of a gender', () => {
    // Not the MPQ export: the export draws faces per race, never an abstract
    // sign, and the gender filter has no race to pick a face from.
    expect(genderMarkUrl('male')).toBe('/images/icons/male.png');
    expect(genderMarkUrl('female')).toBe('/images/icons/female.png');
  });

  it('names the one box these marks come in', () => {
    // Measured on the files: 16×16 PNGs, the only size that exists for them.
    for (const mark of GENDER_MARKS) {
      expect(genderMarkUrl(mark)).toMatch(/\.png$/);
    }
    expect(GENDER_MARK_PIXELS).toEqual({ width: 16, height: 16 });
  });
});
