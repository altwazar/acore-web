import type { CatalogEntry } from '../catalog/dto';
import type { EquipmentItem, EquipmentSocket, EquipmentStat } from './dto';
import { ICON_SIZES, wowIconUrl, type IconSize } from '../../shared/assets/icons';

// --- icons -------------------------------------------------------------------

// The API sends only the file name (lowercase, no extension) and documents the
// path the frontend has to build: /images/wow/icons/{size}/<icon>.jpg. The files
// come from the client's MPQs and live in the gitignored static/ directory — the
// dev server, nginx and the container each mount it (see AGENTS.md). The rules of
// that path — the sizes and their extensions — are shared with the other art in
// src/shared/assets, which the panel re-exports as its own vocabulary.
export { ICON_SIZES };
export type { IconSize };

// The card draws the largest export: 56x56, which is what the panel's tiles show
// at their natural size. (In a real MPQ export `tiny` may be missing for an icon
// while the other three sizes are there, so the choice is not cosmetic.)
export const CARD_ICON_SIZE: IconSize = 'large';

export function iconUrl(icon: string, size: IconSize = CARD_ICON_SIZE): string {
  return wowIconUrl(icon, size);
}

// --- slots -------------------------------------------------------------------

// One position of the equipment area: either worn (the row that stands in it) or
// empty (the dictionary's name and nothing to draw).
export interface EquipmentCell {
  slot: number;
  /** The label of the position: the row's name, the dictionary's, or none. */
  label: string | undefined;
  item: EquipmentItem | undefined;
}

/**
 * Positions to draw, in the order of the slot dictionary. A position with no row
 * stays on the screen — "the character wears nothing here" is the state of the
 * card, and the dictionary is the API's own list of the equipment area
 * (/catalog/equipment-slots), so an empty tile is data rather than an invention.
 *
 * Without the dictionary (its request failed, and the page keeps working) only
 * the worn rows are drawn: an unnamed empty position has nothing honest to say,
 * and the row itself already carries its slotName. Rows whose code the dictionary
 * does not know, and any second row on one slot, join the end instead of
 * disappearing.
 */
export function equipmentGrid(items: EquipmentItem[], slots: CatalogEntry[] | undefined): EquipmentCell[] {
  const worn = new Map<number, EquipmentItem>();
  const extra: EquipmentItem[] = [];
  for (const item of items) {
    if (worn.has(item.slot)) extra.push(item);
    else worn.set(item.slot, item);
  }

  if (!slots) {
    const rows = [...worn.values()].sort((a, b) => a.slot - b.slot);
    return rows.map((item) => ({ slot: item.slot, label: item.slotName, item }));
  }

  const known = new Set(slots.map((entry) => entry.code));
  const cells: EquipmentCell[] = slots.map((entry) => {
    const item = worn.get(entry.code);
    // The row's own name wins: it is the answer about this character, the
    // dictionary is the same table read separately.
    return { slot: entry.code, label: item?.slotName ?? entry.name, item };
  });
  const rest = [...worn.entries()]
    .filter(([slot]) => !known.has(slot))
    .sort(([a], [b]) => a - b)
    .map(([slot, item]) => ({ slot, label: item.slotName, item }));
  return [...cells, ...rest, ...extra.map((item) => ({ slot: item.slot, label: item.slotName, item }))];
}

// --- per-item texts ----------------------------------------------------------

// The panel reads these to decide whether a line earns its place: the contract
// leaves out a field the item does not have, so "absent" and "zero" are the two
// cases to tell apart (armor is 0 for anything that is not armor, while
// durability simply is not there for a ring).
export function hasDurability(item: EquipmentItem): boolean {
  return item.durabilityCurrent !== undefined && item.durabilityMax !== undefined;
}

export function hasDamage(item: EquipmentItem): boolean {
  return (item.damages?.length ?? 0) > 0;
}

/** Name of a stat, of a damage school or of a socket: an unknown code has none. */
export function statLabel(stat: EquipmentStat): string | undefined {
  return stat.name;
}

export function socketLabel(socket: EquipmentSocket): string | undefined {
  return socket.colorName;
}

/**
 * The name of the item the way the client spells it: the name of the template plus
 * the random suffix of the instance, with a space between them — «Battleforge
 * Girdle of the Bear». The answer keeps the two apart (`name` is
 * item_template.name, `randomProperty.name` is the text of
 * item_template_random_properties), and the suffix belongs to the name rather than
 * to the list of facts about the item: a reader who sees only the base name reads
 * another item. The panel paints both halves in the colour of the quality.
 *
 * Note what the halves are localized by: the server translates the name of the
 * template and sends the text of the suffix in English whatever ?locale= says, so
 * at ruRU the join reads «Ремень боевого горна of the Bear». That is the data; the
 * frontend translates neither half.
 */
export function itemNameParts(item: EquipmentItem): [base: string, suffix: string | undefined] {
  return [item.name, item.randomProperty?.name];
}
