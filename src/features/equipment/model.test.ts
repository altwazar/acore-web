import { describe, expect, it } from 'vitest';
import catalogSlots from '../../test/fixtures/catalog-equipment-slots.json';
import equipmentEnchanted from '../../test/fixtures/character-equipment-enchanted.json';
import equipmentFull from '../../test/fixtures/character-equipment-full.json';
import equipmentPlain from '../../test/fixtures/character-equipment-plain.json';
import equipmentRandom from '../../test/fixtures/character-equipment-random.json';
import { EquipmentResponseSchema, type EquipmentItem } from './dto';
import {
  CARD_ICON_SIZE,
  ICON_SIZES,
  equipmentGrid,
  hasDamage,
  hasDurability,
  iconUrl,
  itemNameParts,
} from './model';

const slots = catalogSlots.data;
const tatasia = EquipmentResponseSchema.parse(equipmentEnchanted).data.items;
const merinna = EquipmentResponseSchema.parse(equipmentFull).data.items;
const keles = EquipmentResponseSchema.parse(equipmentRandom).data.items;

describe('iconUrl', () => {
  it('builds the path the contract documents, from the name it sends', () => {
    expect(iconUrl('inv_helmet_130')).toBe('/images/wow/icons/large/inv_helmet_130.jpg');
    expect(iconUrl('inv_helmet_130', 'medium')).toBe('/images/wow/icons/medium/inv_helmet_130.jpg');
  });

  it('draws the card at the largest size of the export', () => {
    expect(ICON_SIZES).toContain(CARD_ICON_SIZE);
    expect(CARD_ICON_SIZE).toBe('large');
  });
});

describe('equipmentGrid', () => {
  it('draws one cell per position of the dictionary, empty ones included', () => {
    const cells = equipmentGrid(tatasia, slots);
    // 18 worn items and the dictionary's 20 positions: Body and Tabard are the
    // positions this character wears nothing in, and they stay on the screen.
    expect(cells).toHaveLength(20);
    expect(cells.map((c) => c.slot)).toEqual(slots.map((s) => s.code));
    const empty = cells.filter((c) => c.item === undefined);
    expect(empty.map((c) => [c.slot, c.label])).toEqual([
      [3, 'Body'],
      [18, 'Tabard'],
    ]);
  });

  it('prefers the slot name the row carries to the dictionary entry', () => {
    const cells = equipmentGrid(merinna, slots);
    expect(cells[0]?.label).toBe('Head');
    expect(cells[0]?.item?.name).toBe('Forgotten Shadow Hood');
  });

  it('keeps the worn rows without the dictionary, and drops the empty positions', () => {
    // A failed dictionary request leaves nothing to label an empty position with,
    // so the panel shows what the answer named by itself.
    const cells = equipmentGrid(tatasia, undefined);
    expect(cells).toHaveLength(18);
    expect(cells.every((c) => c.item !== undefined)).toBe(true);
    expect(cells.map((c) => c.label)).toEqual(tatasia.map((i) => i.slotName));
  });

  it('sorts the rows it is given without the dictionary', () => {
    const shuffled = [...equipmentPlain.data.items].reverse();
    expect(equipmentGrid(shuffled, undefined).map((c) => c.slot)).toEqual([3, 6, 7, 15, 17]);
  });

  it('keeps a position the dictionary does not know and a second row of one slot', () => {
    // Neither may disappear: an unknown code is data the frontend has to show as
    // a number, and a row that vanished would hide something the character wears.
    const stranger: EquipmentItem = { ...tatasia[0]!, slot: 20, slotName: undefined };
    const twice: EquipmentItem = { ...tatasia[0]!, itemGuid: tatasia[0]!.itemGuid + 1 };
    const cells = equipmentGrid([...tatasia, twice, stranger], slots);
    const last = cells.slice(-2);
    expect(last.map((c) => c.slot)).toEqual([20, 0]);
    expect(cells.filter((c) => c.slot === 0)).toHaveLength(2);
    expect(cells.find((c) => c.slot === 20)?.label).toBeUndefined();
  });
});

describe('itemNameParts', () => {
  it('splits the name of the template from the suffix of the instance', () => {
    const girdle = keles.find((i) => i.slot === 5)!;
    expect(itemNameParts(girdle)).toEqual(['Battleforge Girdle', 'of the Bear']);
  });

  it('has no suffix for an item that carries none', () => {
    const helm = tatasia.find((i) => i.slot === 0)!;
    expect(itemNameParts(helm)).toEqual(['Planetary Helm', undefined]);
  });

  it('leaves a suffix the dictionary does not name without a text', () => {
    // The panel then prints the id of the property rather than hiding it: the item
    // does have a random property, the server only failed to name it.
    const [base, suffix] = itemNameParts({ ...keles[5]!, randomProperty: { id: 1194 } });
    expect(base).toBe('Battleforge Girdle');
    expect(suffix).toBeUndefined();
  });
});

describe('field tests of a row', () => {
  it('tells an absent durability from a worn one', () => {
    const hood = merinna.find((i) => i.slot === 0)!;
    const pendant = tatasia.find((i) => i.slot === 1)!;
    expect(hasDurability(hood)).toBe(true);
    expect(hasDurability(pendant)).toBe(false);
  });

  it('finds damage only on weapons', () => {
    expect(hasDamage(merinna.find((i) => i.slot === 15)!)).toBe(true);
    expect(hasDamage(merinna.find((i) => i.slot === 0)!)).toBe(false);
  });
});
