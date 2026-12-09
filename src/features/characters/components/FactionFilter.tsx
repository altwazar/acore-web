import { useId } from 'react';
import { FILTER_FLAG_SIZE, factionFlag } from '../icons';
import { type FactionParam } from '../model';
import { IdentityIcon } from './IdentityIcon';

interface FactionFilterProps {
  value: FactionParam;
  /** Caption above the segment, like the one every other filter carries. */
  label: string;
  labels: { all: string; alliance: string; horde: string };
  onChange: (value: FactionParam) => void;
}

/**
 * Three-state control for ?faction=. A segment rather than a list: the parameter
 * has exactly three states, one of which is the default, and the same shape the
 * bots control uses keeps the filter bar from growing another kind of dropdown.
 *
 * A faction is not a catalog entry whose name the API sends us — the words of the
 * parameter are the words of the answer's faction field — so the control borrows
 * the banner of a row, one step smaller than the one a table cell draws.
 */
export function FactionFilter({ value, label, labels, onChange }: FactionFilterProps) {
  const groupId = useId();
  const options: Array<{ faction: FactionParam; label: string }> = [
    { faction: 'all', label: labels.all },
    { faction: 'Alliance', label: labels.alliance },
    { faction: 'Horde', label: labels.horde },
  ];
  return (
    <div className="flex flex-col gap-1 text-xs text-slate-400">
      <span id={groupId}>{label}</span>
      <div
        role="group"
        aria-labelledby={groupId}
        className="flex overflow-hidden rounded border border-slate-700"
      >
        {options.map((option) => {
          const flag = factionFlag(option.faction, FILTER_FLAG_SIZE);
          return (
            <button
              key={option.faction}
              type="button"
              aria-pressed={value === option.faction}
              onClick={() => onChange(option.faction)}
              className={`flex items-center gap-1.5 px-3 py-1 text-sm ${
                value === option.faction
                  ? 'bg-amber-400 font-medium text-slate-900'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {flag ? <IdentityIcon src={flag.src} pixels={flag.box} /> : null}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
