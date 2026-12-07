import { describe, expect, expectTypeOf, it } from 'vitest';
import type { CatalogGuild } from '../catalog/dto';
import type { components, paths } from '../../shared/api/schema';
import charactersAll from '../../test/fixtures/characters-all.json';
import charactersSearch from '../../test/fixtures/characters-search.json';
import {
  CharacterCardSchema,
  CharacterListSchema,
  ListMetaSchema,
  type CharacterCard,
  type CharacterList,
  type ListMeta,
} from './dto';

describe('character DTO types', () => {
  it('stay identical to the generated contract types', () => {
    // Fails typecheck (tsc -b) when openapi.yaml drifts from these zod schemas.
    expectTypeOf<CharacterCard>().toEqualTypeOf<components['schemas']['CharacterCard']>();
    expectTypeOf<ListMeta>().toEqualTypeOf<components['schemas']['ListMeta']>();
    expectTypeOf<CharacterList>().toEqualTypeOf<
      paths['/api/v1/characters']['get']['responses'][200]['content']['application/json']
    >();
  });
});

describe('character DTO schemas', () => {
  it('accept the live response with a guild', () => {
    const parsed = CharacterListSchema.parse(charactersAll);
    expect(parsed.meta.total).toBeGreaterThan(0);
    const withGuild = parsed.data.filter((c) => c.guild !== undefined);
    expect(withGuild.length).toBeGreaterThan(0);
    expect(withGuild[0]?.guild?.name).toBeTruthy();
  });

  it('accept the live search response and keep guild absent, not null', () => {
    const parsed = CharacterListSchema.parse(charactersSearch);
    expect(parsed.data[0]?.name).toBe('Adnin');
    expect(Object.keys(parsed.data[0] ?? {})).toContain('guild');
  });

  it('require every field of a card (required list of the contract)', () => {
    const card = structuredClone((charactersAll.data ?? [])[0]);
    expect(CharacterCardSchema.safeParse(card).success).toBe(true);
    expect(CharacterCardSchema.safeParse({ ...card, faction: 'Neutral' }).success).toBe(false);
    expect(CharacterCardSchema.safeParse({ ...card, isBot: undefined }).success).toBe(false);
  });

  it('give the guild block of a card the same shape as a directory entry', () => {
    // Type level: one list feeds both ?guildName= and ?guildId=, so the card's
    // reference and the directory entry must not drift apart.
    expectTypeOf<NonNullable<CharacterCard['guild']>>().toEqualTypeOf<CatalogGuild>();
  });

  it('require the full meta envelope', () => {    const meta = structuredClone(charactersAll.meta);
    expect(ListMetaSchema.safeParse(meta).success).toBe(true);
    expect(ListMetaSchema.safeParse({ ...meta, order: 'asc' }).success).toBe(true);
    expect(ListMetaSchema.safeParse({ ...meta, order: 'DESC' }).success).toBe(false);
  });
});
