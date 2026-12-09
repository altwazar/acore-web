import { describe, expect, expectTypeOf, it } from 'vitest';
import equipmentEmpty from '../../test/fixtures/character-equipment-empty.json';
import equipmentEnchanted from '../../test/fixtures/character-equipment-enchanted.json';
import equipmentFull from '../../test/fixtures/character-equipment-full.json';
import equipmentPlain from '../../test/fixtures/character-equipment-plain.json';
import equipmentRandom from '../../test/fixtures/character-equipment-random.json';
import type { components, paths } from '../../shared/api/schema';
import {
  EquipmentDamageSchema,
  EquipmentItemSchema,
  EquipmentPayloadSchema,
  EquipmentRefSchema,
  EquipmentResponseSchema,
  EquipmentSocketSchema,
  EquipmentStatSchema,
  type EquipmentDamage,
  type EquipmentItem,
  type EquipmentMeta,
  type EquipmentPayload,
  type EquipmentRef,
  type EquipmentResponse,
  type EquipmentSocket,
  type EquipmentStat,
} from './dto';

// The five fixtures are live answers of the seeded database: Merinna (full: every
// optional block at once), Tatasia (enchanted: ten enchants, no set), Keles
// (random: the random suffix a template never carries), Auction (plain: five
// level-1 items, most fields absent) and the empty list stitched out of Auction's
// answer — the seed has nobody wearing nothing.

describe('equipment DTO types', () => {
  it('stay identical to the generated contract types', () => {
    expectTypeOf<EquipmentPayload>().toEqualTypeOf<components['schemas']['EquipmentPayload']>();
    expectTypeOf<EquipmentMeta>().toEqualTypeOf<components['schemas']['EquipmentMeta']>();
    expectTypeOf<EquipmentItem>().toEqualTypeOf<components['schemas']['EquipmentItem']>();
    expectTypeOf<EquipmentDamage>().toEqualTypeOf<components['schemas']['EquipmentDamage']>();
    expectTypeOf<EquipmentStat>().toEqualTypeOf<components['schemas']['EquipmentStat']>();
    expectTypeOf<EquipmentSocket>().toEqualTypeOf<components['schemas']['EquipmentSocket']>();
    expectTypeOf<EquipmentRef>().toEqualTypeOf<components['schemas']['EquipmentRef']>();
    expectTypeOf<EquipmentResponse>().toEqualTypeOf<
      paths['/api/v1/characters/by-name/{name}/equipment']['get']['responses'][200]['content']['application/json']
    >();
  });
});

describe('equipment DTO schemas', () => {
  it('accept the full answer and keep the order of the slots', () => {
    const parsed = EquipmentResponseSchema.parse(equipmentFull);
    expect(parsed.data.characterName).toBe('Merinna');
    expect(parsed.data.items).toHaveLength(18);
    // The contract orders the list by slot; the grid trusts that order.
    const slots = parsed.data.items.map((i) => i.slot);
    expect(slots).toEqual([...slots].sort((a, b) => a - b));
    expect(parsed.meta).toEqual({ locale: 'enUS' });
  });

  it('carry the reference objects of the item that has them all', () => {
    const hood = EquipmentResponseSchema.parse(equipmentFull).data.items.find((i) => i.slot === 0);
    expect(hood?.enchant).toEqual({ id: 3820, name: '+30 Spell Power and 20 Critical strike rating.' });
    expect(hood?.socketBonus).toEqual({ id: 3303, name: '+8 Haste Rating' });
    expect(hood?.sockets).toEqual([
      { color: 1, colorName: 'Meta' },
      { color: 8, colorName: 'Blue' },
    ]);
    const robe = EquipmentResponseSchema.parse(equipmentFull).data.items.find((i) => i.slot === 4);
    expect(robe?.set).toEqual({ id: 764, name: 'Duskweaver' });
  });

  it('keep the random suffix separate from the enchant of the same item', () => {
    // Keles wears two items whose suffix comes from randomPropertyId while the
    // enchant of the same instance comes from item_instance.enchantments: the two
    // are independent fields and may sit on one row.
    const parsed = EquipmentResponseSchema.parse(equipmentRandom);
    const girdle = parsed.data.items.find((i) => i.slot === 5);
    expect(girdle?.name).toBe('Battleforge Girdle');
    expect(girdle?.randomProperty).toEqual({ id: 1194, name: 'of the Bear' });
    expect(girdle?.enchant).toBeUndefined();
  });

  it('leave out the fields an item does not have, rather than holding null', () => {
    const parsed = EquipmentResponseSchema.parse(equipmentPlain);
    expect(parsed.data.items).toHaveLength(5);
    const shirt = parsed.data.items.find((i) => i.slot === 3);
    expect(shirt?.name).toBe('Thug Shirt');
    // A common shirt of a level-1 character: no enchant, no socket, no damage, and
    // no durability pair at all — the template cannot wear out. The trousers in the
    // same answer do have one (25 of 25), which is why absence and zero are not the
    // same thing here.
    expect(Object.keys(shirt ?? {})).not.toContain('enchant');
    expect(Object.keys(shirt ?? {})).not.toContain('durabilityCurrent');
    const dagger = parsed.data.items.find((i) => i.slot === 15);
    expect(dagger?.damages?.[0]).toEqual({ min: 1, max: 2, type: 0, typeName: 'Physical' });
    expect(dagger?.delay).toBe(1600);
  });

  it('accept an empty list of worn items', () => {
    const parsed = EquipmentPayloadSchema.parse(equipmentEmpty.data);
    expect(parsed.items).toEqual([]);
    expect(parsed.characterName).toBe('Auction');
  });

  it('require the fields the contract marks required', () => {
    const item = structuredClone(EquipmentResponseSchema.parse(equipmentEnchanted).data.items[0]);
    expect(EquipmentItemSchema.safeParse(item).success).toBe(true);
    expect(EquipmentItemSchema.safeParse({ ...item, itemLevel: undefined }).success).toBe(false);
    expect(EquipmentItemSchema.safeParse({ ...item, slotName: undefined }).success).toBe(true);
    expect(EquipmentRefSchema.safeParse({ name: 'no id' }).success).toBe(false);
    expect(EquipmentSocketSchema.safeParse({ color: 3 }).success).toBe(true);
    expect(EquipmentStatSchema.safeParse({ type: 4, value: -30 }).success).toBe(true);
    expect(EquipmentDamageSchema.safeParse({ min: 1.5, max: 2.5, type: 0 }).success).toBe(true);
  });
});
