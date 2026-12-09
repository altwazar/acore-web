import type { ReactNode } from 'react';
import { formatNumber } from '../../../shared/format/numbers';
import type { Locale } from '../../../shared/i18n';
import { Code, Empty, Note } from '../../characters/components/StatList';
import type { EquipmentItem, EquipmentRef } from '../dto';
import { qualityColor, socketColor } from '../item-colors';
import { hasDurability, itemNameParts, socketLabel, statLabel, type EquipmentCell } from '../model';
import { ItemIcon } from './ItemIcon';

export interface EquipmentLabels {
  empty: string;
  itemLevel: string;
  requiredLevel: string;
  durability: string;
  armor: string;
  block: string;
  containerSlots: string;
  speed: string;
  damage: string;
  stats: string;
  sockets: string;
  socketBonus: string;
  enchant: string;
  set: string;
}

interface CharacterEquipmentPanelProps {
  // Positions of the equipment area, in the order of the slot dictionary, with the
  // worn item of each (or none) — computed by model.equipmentGrid.
  cells: EquipmentCell[];
  labels: EquipmentLabels;
  units: { milliseconds: string };
  locale: Locale;
}

// The gear of the character: one tile per position of the equipment area, empty
// ones included, so the card reads as what the character wears and what they left
// out. The order and the names of the positions come from the API's own slot
// dictionary; everything inside a tile is a field of the item row.
export function CharacterEquipmentPanel({ cells, labels, units, locale }: CharacterEquipmentPanelProps) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {cells.map((cell) => (
        // The guid of the instance identifies the row (itemEntry is the shared
        // template); an empty position is identified by its slot alone.
        <li
          key={`${cell.slot}:${cell.item?.itemGuid ?? 'empty'}`}
          className="rounded border border-slate-800 bg-slate-900/60 p-3"
        >
          <p className="text-[10px] uppercase tracking-wider text-slate-500">
            {cell.label ?? <Code value={cell.slot} />}
          </p>
          {cell.item ? (
            <ItemTile item={cell.item} labels={labels} units={units} locale={locale} />
          ) : (
            // Nothing stands in the position — the API simply sent no row for it.
            <div className="flex items-center gap-3 py-1">
              <span
                aria-hidden
                className="block h-14 w-14 shrink-0 rounded border border-dashed border-slate-800"
              />
              <Empty />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

interface ItemTileProps {
  item: EquipmentItem;
  labels: EquipmentLabels;
  units: { milliseconds: string };
  locale: Locale;
}

function ItemTile({ item, labels, units, locale }: ItemTileProps) {
  const color = qualityColor(item.quality);
  const [name, suffix] = itemNameParts(item);
  return (
    <div className="flex gap-3">
      <ItemIcon icon={item.icon} quality={item.quality} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">
          {/* One span for the name and its suffix, in the colour of the quality:
              «Battleforge Girdle of the Bear» is one name, and an item shown without
              its suffix is a different item to whoever reads the tile. The quality
              word the row carries rides next to it, for a reader who cannot tell the
              shades apart. */}
          <span style={color ? { color } : undefined}>{suffix ? `${name} ${suffix}` : name}</span>
          {item.randomProperty && item.randomProperty.name === undefined ? (
            // A suffix the server cannot name is still a property the item has.
            <Code value={item.randomProperty.id} />
          ) : null}
          {item.qualityName ? <Note>{item.qualityName}</Note> : null}
        </p>
        <dl className="mt-1 space-y-0.5">
          {rows(item, labels, units, locale).map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-3">
              <dt className="text-[10px] uppercase tracking-wide text-slate-500">{row.label}</dt>
              <dd className="text-right text-sm tabular-nums text-slate-200">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

// Rows a tile carries: the contract leaves a field out when the item does not
// have it, so every row asks whether it has something to say. A zero is treated
// per field — armor and block are 0 for things that are not armor and not shields,
// requiredLevel is 0 for "no level needed" — while an absent durability means the
// item cannot wear out at all.
function rows(
  item: EquipmentItem,
  labels: EquipmentLabels,
  units: { milliseconds: string },
  locale: Locale,
): Array<{ label: string; value: ReactNode }> {
  const rows: Array<{ label: string; value: ReactNode }> = [
    { label: labels.itemLevel, value: formatNumber(item.itemLevel, locale) },
  ];
  if (item.requiredLevel > 0) {
    rows.push({ label: labels.requiredLevel, value: formatNumber(item.requiredLevel, locale) });
  }
  if (item.armor > 0) rows.push({ label: labels.armor, value: formatNumber(item.armor, locale) });
  if (item.block > 0) rows.push({ label: labels.block, value: formatNumber(item.block, locale) });

  const damages = item.damages ?? [];
  if (damages.length > 0) {
    rows.push({
      label: labels.damage,
      value: (
        <>
          {damages.map((damage, index) => (
            <span key={index} className="block">
              {formatNumber(damage.min, locale)}–{formatNumber(damage.max, locale)}{' '}
              {damage.typeName ?? <Code value={damage.type} />}
            </span>
          ))}
        </>
      ),
    });
  }
  if (item.delay !== undefined) {
    rows.push({
      label: labels.speed,
      value: `${formatNumber(item.delay, locale)} ${units.milliseconds}`,
    });
  }
  if (hasDurability(item)) {
    rows.push({
      label: labels.durability,
      value: `${formatNumber(item.durabilityCurrent!, locale)} / ${formatNumber(item.durabilityMax!, locale)}`,
    });
  }
  if (item.containerSlots !== undefined) {
    rows.push({ label: labels.containerSlots, value: formatNumber(item.containerSlots, locale) });
  }

  const stats = item.stats ?? [];
  if (stats.length > 0) {
    rows.push({
      label: labels.stats,
      value: stats.map((stat, index) => (
        <span key={stat.type}>
          {index > 0 ? ', ' : ''}
          {statLabel(stat) ?? <Code value={stat.type} />} {formatNumber(stat.value, locale)}
        </span>
      )),
    });
  }

  const sockets = item.sockets ?? [];
  if (sockets.length > 0) {
    rows.push({
      label: labels.sockets,
      value: sockets.map((socket) => (
        <span key={socket.color} className="ml-2 inline-flex items-center gap-1 first:ml-0">
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-full border border-slate-700"
            style={socketColor(socket.color) ? { background: socketColor(socket.color) } : undefined}
          />
          {socketLabel(socket) ?? <Code value={socket.color} />}
        </span>
      )),
    });
  }

  for (const [label, ref] of [
    [labels.socketBonus, item.socketBonus],
    [labels.enchant, item.enchant],
    [labels.set, item.set],
  ] as Array<[string, EquipmentRef | undefined]>) {
    if (ref) rows.push({ label, value: ref.name ?? <Code value={ref.id} /> });
  }

  return rows;
}
