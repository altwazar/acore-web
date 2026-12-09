import { describe, expect, expectTypeOf, it } from 'vitest';
import catalogClasses from '../../test/fixtures/catalog-classes.json';
import catalogEquipmentSlots from '../../test/fixtures/catalog-equipment-slots.json';
import catalogGenders from '../../test/fixtures/catalog-genders.json';
import catalogGuilds from '../../test/fixtures/catalog-guilds.json';
import catalogRaces from '../../test/fixtures/catalog-races.json';
import type { components, paths } from '../../shared/api/schema';
import {
  CatalogEntrySchema,
  CatalogGuildSchema,
  CatalogRaceSchema,
  GuildListSchema,
  RaceListSchema,
  SimpleListSchema,
  type CatalogGuild,
  type CatalogRace,
  type GuildList,
  type RaceList,
  type SimpleList,
} from './dto';

describe('catalog DTO types', () => {
  it('stay identical to the generated contract types', () => {
    expectTypeOf<CatalogRace>().toEqualTypeOf<components['schemas']['CatalogRace']>();
    expectTypeOf<CatalogGuild>().toEqualTypeOf<components['schemas']['CatalogGuild']>();
    expectTypeOf<RaceList>().toEqualTypeOf<
      paths['/api/v1/catalog/races']['get']['responses'][200]['content']['application/json']
    >();
    expectTypeOf<GuildList>().toEqualTypeOf<
      paths['/api/v1/catalog/guilds']['get']['responses'][200]['content']['application/json']
    >();
    // The slot dictionary is the plain list shape: code plus name, nothing else.
    expectTypeOf<SimpleList>().toEqualTypeOf<
      paths['/api/v1/catalog/equipment-slots']['get']['responses'][200]['content']['application/json']
    >();
  });
});

describe('catalog DTO schemas', () => {
  it('accept the live race reference (10 playable races, no 9)', () => {
    const parsed = RaceListSchema.parse(catalogRaces);
    expect(parsed.data).toHaveLength(10);
    expect(parsed.data.map((r) => r.code)).not.toContain(9);
    expect(parsed.meta.total).toBe(10);
  });

  it('accept the live class and gender references (no unused code 10)', () => {
    const classes = SimpleListSchema.parse(catalogClasses);
    const genders = SimpleListSchema.parse(catalogGenders);
    expect(classes.data).toHaveLength(10);
    expect(classes.data.map((c) => c.code)).not.toContain(10);
    expect(genders.data).toEqual([
      { code: 0, name: 'Male' },
      { code: 1, name: 'Female' },
    ]);
  });

  it('accept the live guild directory (21 seeded guilds, ordered by name)', () => {
    const parsed = GuildListSchema.parse(catalogGuilds);
    expect(parsed.data).toHaveLength(21);
    expect(parsed.meta).toEqual({ total: 21, locale: 'enUS' });
    // guild.name is utf8mb4_unicode_ci, guildid is the tiebreaker: this is the
    // order the character list's filter is fed by.
    expect(parsed.data.slice(0, 3)).toEqual([
      { id: 8, name: 'Apocalyptic Lament' },
      { id: 6, name: 'Border Knights' },
      { id: 4, name: 'Brotherhood of Twilight' },
    ]);
    expect(parsed.data[20]).toEqual({ id: 17, name: 'White Tower' });
    const position = new Map(parsed.data.map((g, i) => [g.name, i]));
    expect(position.get('Restless Fools')).toBeLessThan(
      position.get('Restoration of the Mind') as number,
    );
    expect(position.get('Shadow Ghosts')).toBeLessThan(position.get('Shattered Legacy') as number);
    // Exactly the two fields of the directory: the guild-card columns (motd,
    // info, BankMoney) must not leak into the autocomplete payload. The zod pin
    // above already ties this shape to the contract's CatalogGuild.
    expect(CatalogGuildSchema.safeParse(parsed.data[0]).success).toBe(true);
    expect(Object.keys(parsed.data[0] ?? {})).toEqual(['id', 'name']);
  });

  it('accept the live equipment-slot dictionary (the twenty positions 0..19)', () => {
    const parsed = SimpleListSchema.parse(catalogEquipmentSlots);
    expect(parsed.data).toHaveLength(20);
    // The same codes the equipment answer calls slot/slotName, and no bag cells:
    // the cells of a worn bag and the bank are not positions of the area.
    expect(parsed.data.map((entry) => entry.code)).toEqual([...Array(20).keys()]);
    expect(parsed.data[0]).toEqual({ code: 0, name: 'Head' });
    expect(parsed.data[19]).toEqual({ code: 19, name: 'Bag1' });
    expect(parsed.meta).toEqual({ total: 20, locale: 'enUS' });
  });

  it('keeps faction on races and reject a plain entry missing it', () => {
    expect(CatalogRaceSchema.safeParse(catalogRaces.data[0]).success).toBe(true);
    expect(CatalogEntrySchema.safeParse(catalogRaces.data[0]).success).toBe(true);
    expect(CatalogRaceSchema.safeParse(catalogClasses.data[0]).success).toBe(false);
  });
});
