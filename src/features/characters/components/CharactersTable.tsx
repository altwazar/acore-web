import type { CharacterCard } from '../dto';
import { classColor } from '../class-colors';
import { avatarStem, classIconStem, factionFlag, identityIconUrl, IDENTITY_FLAG_SIZE, IDENTITY_ICON_SIZE } from '../icons';
import { CharacterNameLink } from './CharacterNameLink';
import { IdentityIcon } from './IdentityIcon';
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
// The art of a row (portrait, class crest, faction banner) is drawn from the
// codes the answer carries — see ../icons.ts — and never replaces a word: every
// value the API sent is still printed next to its picture.
export function CharactersTable({
  rows,
  labels,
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
        {rows.map((card) => {
          const flag = factionFlag(card.faction, IDENTITY_FLAG_SIZE);
          return (
            <tr key={card.id} className="border-b border-slate-800/60 hover:bg-slate-900">
              <td className="py-1.5 pr-3 tabular-nums text-slate-500">{card.id}</td>
              <td className="py-1.5 pr-3">
                <div className="flex items-center gap-2">
                  <IdentityIcon src={identityIconUrl(avatarStem(card))} size={IDENTITY_ICON_SIZE} />
                  <CharacterNameLink name={card.name} />
                  {card.isBot ? (
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-400">
                      {botBadge}
                    </span>
                  ) : null}
                </div>
              </td>
              <td className="py-1.5 pr-3 tabular-nums">{card.level}</td>
              {/* genderName is a value the API returns, so it is printed as sent. */}
              <td className="py-1.5 pr-3">{card.genderName}</td>
              <td className="py-1.5 pr-3">
                <div className="flex items-center gap-2">
                  <IdentityIcon src={flag?.src} size={IDENTITY_FLAG_SIZE} pixels={flag?.box} />
                  {/* The banner only decorates the race: faction stays the color,
                      because that is what the answer's faction field maps to here. */}
                  <span className={card.faction === 'Horde' ? 'text-red-400' : 'text-sky-400'}>
                    {card.raceName}
                  </span>
                </div>
              </td>
              <td className="py-1.5 pr-3">
                <div className="flex items-center gap-2">
                  <IdentityIcon
                    src={identityIconUrl(classIconStem(card.class))}
                    size={IDENTITY_ICON_SIZE}
                  />
                  <span style={{ color: classColor(card.className) }}>{card.className}</span>
                </div>
              </td>
              <td className="py-1.5">{card.guild ? card.guild.name : <span aria-hidden>{guildless}</span>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
