import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import catalogSlots from '../../../test/fixtures/catalog-equipment-slots.json';
import equipmentEnchanted from '../../../test/fixtures/character-equipment-enchanted.json';
import equipmentFull from '../../../test/fixtures/character-equipment-full.json';
import equipmentRandom from '../../../test/fixtures/character-equipment-random.json';
import { messagesByLocale } from '../../../shared/i18n';
import { EquipmentResponseSchema } from '../dto';
import { equipmentGrid } from '../model';
import { CharacterEquipmentPanel } from './CharacterEquipmentPanel';

const labels = messagesByLocale.enUS.character.equipment;
const units = { milliseconds: messagesByLocale.enUS.common.units.milliseconds };

function renderPanel(fixture: { data: unknown; meta: unknown }) {
  const items = EquipmentResponseSchema.parse(fixture).data.items;
  return render(
    <CharacterEquipmentPanel
      cells={equipmentGrid(items, catalogSlots.data)}
      labels={labels}
      units={units}
      locale="enUS"
    />,
  );
}

describe('CharacterEquipmentPanel', () => {
  it('draws one tile per position of the equipment area', () => {
    const { container } = renderPanel(equipmentEnchanted);
    // 18 worn items, 20 positions: the character simply wears nothing in Body and
    // Tabard, and the card says so instead of hiding the row.
    expect(screen.getAllByRole('listitem')).toHaveLength(20);
    expect(screen.getByText('Head')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
    expect(screen.getByText('Tabard')).toBeInTheDocument();
    expect(container.querySelectorAll('img')).toHaveLength(18);
  });

  it('writes what the item is, in the words the answer sent', () => {
    renderPanel(equipmentEnchanted);
    expect(screen.getByText('Planetary Helm')).toBeInTheDocument();
    // The quality is data: the word of the row, not our translation of it, and
    // several items of this answer share it. The row labels are the dictionary's.
    expect(screen.getAllByText('Rare').length).toBeGreaterThan(1);
    expect(screen.getAllByText('Item level').length).toBe(18);
    expect(screen.getAllByText('Requires level').length).toBeGreaterThan(1);
  });

  it('writes the numbers of the row, and only those it has', () => {
    renderPanel(equipmentEnchanted);
    const helm = screen.getByText('Planetary Helm').closest('li');
    expect(helm).toHaveTextContent('200');
    expect(helm).toHaveTextContent('80');
    expect(helm).toHaveTextContent('1,760'); // armor, grouped by the locale
    expect(helm).toHaveTextContent('80 / 80'); // durability current / max
    expect(helm).toHaveTextContent('Strength 80');
    expect(helm).toHaveTextContent('+37 Stamina and +20 Defense Rating'); // enchant
    // A neck has no durability and a bag no wear: the row is absent, not zero.
    const pendant = screen.getByText("Shadowseeker's Pendant").closest('li');
    expect(pendant?.textContent).not.toContain('Durability');
    const bag = screen.getByText('Portable Hole').closest('li');
    expect(bag).toHaveTextContent('Slots');
    expect(bag?.textContent).not.toContain('Durability');
  });

  it('writes the damage and the speed of a weapon', () => {
    renderPanel(equipmentEnchanted);
    const axe = screen.getByText("Cloudstrider's Waraxe").closest('li');
    expect(axe).toHaveTextContent('173–322 Physical');
    expect(axe).toHaveTextContent('1,900 ms');
    expect(axe).toHaveTextContent('Blood Draining'); // the enchant of the instance
  });

  it('writes the block of a shield and no armor row for something that is not armor', () => {
    renderPanel(equipmentEnchanted);
    const shield = screen.getByText('Bulwark of the Noble Protector').closest('li');
    expect(shield).toHaveTextContent('7,278');
    expect(shield).toHaveTextContent('204');
    const band = screen.getByText('Unsmashable Heavy Band').closest('li');
    expect(band?.textContent).not.toContain('Armor');
    expect(band?.textContent).not.toContain('Block');
  });

  it('writes the set, the sockets and the socket bonus of the items that have them', () => {
    renderPanel(equipmentFull);
    const hood = screen.getByText('Forgotten Shadow Hood').closest('li');
    expect(hood).toHaveTextContent('Meta');
    expect(hood).toHaveTextContent('Blue');
    expect(hood).toHaveTextContent('+8 Haste Rating');
    const robe = screen.getByText('Black Duskweave Robe').closest('li');
    expect(robe).toHaveTextContent('Duskweaver');
    expect(robe?.textContent).not.toContain('Sockets');
  });

  it('spells the name of an instance with its suffix, as one name', () => {
    renderPanel(equipmentRandom);
    const girdle = screen.getByText('Battleforge Girdle of the Bear').closest('li');
    // The answer sends the name of the template and the suffix separately; the tile
    // joins them the way the client does, and the suffix is painted in the colour of
    // the quality along with the rest of the name — one span, not a row.
    expect(girdle?.querySelector('span')?.textContent).toBe('Battleforge Girdle of the Bear');
    expect(girdle?.textContent).not.toContain('Random property');
    // And the tile claims no enchant this instance does not carry.
    expect(girdle?.textContent).not.toContain('Enchant');
  });

  it('names a suffix the dictionary does not know by its code', () => {
    const anonymous = {
      ...EquipmentResponseSchema.parse(equipmentRandom).data.items.find((i) => i.slot === 5)!,
      randomProperty: { id: 1194 },
    };
    render(
      <CharacterEquipmentPanel
        cells={equipmentGrid([anonymous], catalogSlots.data)}
        labels={labels}
        units={units}
        locale="enUS"
      />,
    );
    // The suffix is part of the name: without a text for it the name keeps its own
    // words and the id of the property appears next to it, never swallowed.
    expect(screen.getByText('Battleforge Girdle')).toBeInTheDocument();
    expect(screen.getByText('1194')).toBeInTheDocument();
  });

  it('marks an empty position without an icon and without a name', () => {
    const { container } = renderPanel(equipmentEnchanted);
    const body = screen.getByText('Body').closest('li');
    expect(body?.querySelector('img')).toBeNull();
    expect(body?.textContent).toContain('—');
    expect(container.textContent).toContain('Bag1');
  });
});
