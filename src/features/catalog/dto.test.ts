import { describe, expect, expectTypeOf, it } from 'vitest';
import catalogClasses from '../../test/fixtures/catalog-classes.json';
import catalogGenders from '../../test/fixtures/catalog-genders.json';
import catalogRaces from '../../test/fixtures/catalog-races.json';
import type { components, paths } from '../../shared/api/schema';
import {
  CatalogEntrySchema,
  CatalogRaceSchema,
  RaceListSchema,
  SimpleListSchema,
  type CatalogRace,
  type RaceList,
} from './dto';

describe('catalog DTO types', () => {
  it('stay identical to the generated contract types', () => {
    expectTypeOf<CatalogRace>().toEqualTypeOf<components['schemas']['CatalogRace']>();
    expectTypeOf<RaceList>().toEqualTypeOf<
      paths['/api/v1/catalog/races']['get']['responses'][200]['content']['application/json']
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

  it('keep faction on races and reject a plain entry missing it', () => {
    expect(CatalogRaceSchema.safeParse(catalogRaces.data[0]).success).toBe(true);
    expect(CatalogEntrySchema.safeParse(catalogRaces.data[0]).success).toBe(true);
    expect(CatalogRaceSchema.safeParse(catalogClasses.data[0]).success).toBe(false);
  });
});
