import type { CharacterCard } from '../dto';
import { classColor } from '../class-colors';
import type { SortField, SortOrder } from '../model';

interface CharactersTableProps {
  rows: CharacterCard[];
  labels: {
    id: string;
    name: string;
    level: string;
    gender: string;
    race: string;
    class: string;
    guild: string;
  };
  /** Localized genderName: the API keeps Male/Female in every locale. */
  genderLabels: Record<string, string>;
  botBadge: string;
  guildless: string;
  sort: SortField;
  order: SortOrder;
  onSort: (field: SortField) => void;
}

// Sortable column headers in display order; guildName sorts by the joined guild.
const COLUMNS: Array<{ field: SortField; labelKey: keyof CharactersTableProps['labels'] }> = [
  { field: 'id', labelKey: 'id' },
  { field: 'name', labelKey: 'name' },
  { field: 'level', labelKey: 'level' },
  { field: 'gender', labelKey: 'gender' },
  { field: 'race', labelKey: 'race' },
  { field: 'class', labelKey: 'class' },
  { field: 'guildName', labelKey: 'guild' },
];

// Presentation-only table: rows in, DOM out, no fetch and no URL knowledge.
export function CharactersTable({
  rows,
  labels,
  genderLabels,
  botBadge,
  guildless,
  sort,
  order,
  onSort,
}: CharactersTableProps) {
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="border-b border-slate-700 text-left">
          {COLUMNS.map((column) => {
            const active = column.field === sort;
            return (
              <th
                key={column.field}
                scope="col"
                aria-sort={active ? (order === 'asc' ? 'ascending' : 'descending') : 'none'}
              >
                <button
                  type="button"
                  onClick={() => onSort(column.field)}
                  className="flex items-center gap-1 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-amber-300"
                >
                  {labels[column.labelKey]}
                  <span aria-hidden className={active ? 'text-amber-300' : 'invisible'}>
                    {order === 'asc' || !active ? '▲' : '▼'}
                  </span>
                </button>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map((card) => (
          <tr key={card.id} className="border-b border-slate-800/60 hover:bg-slate-900">
            <td className="py-1.5 pr-3 tabular-nums text-slate-500">{card.id}</td>
            <td className="py-1.5 pr-3">
              <span className="font-medium text-slate-100">{card.name}</span>
              {card.isBot ? (
                <span className="ml-2 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-400">
                  {botBadge}
                </span>
              ) : null}
            </td>
            <td className="py-1.5 pr-3 tabular-nums">{card.level}</td>
            <td className="py-1.5 pr-3">{genderLabels[card.genderName] ?? card.genderName}</td>
            <td className="py-1.5 pr-3">
              <span className={card.faction === 'Horde' ? 'text-red-400' : 'text-sky-400'}>
                {card.raceName}
              </span>
            </td>
            <td className="py-1.5 pr-3">
              <span style={{ color: classColor(card.className) }}>{card.className}</span>
            </td>
            <td className="py-1.5">{card.guild ? card.guild.name : <span aria-hidden>{guildless}</span>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
