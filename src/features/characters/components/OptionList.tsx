import { useId, useState, type KeyboardEvent, type FocusEvent } from 'react';
import type { FilterArt } from '../icons';
import { IdentityIcon } from './IdentityIcon';

export interface FilterOption {
  /** Serialized value; '' is the "no filter" row the control owns. */
  value: string;
  label: string;
  /** The pictures of this value: empty for "All" and for a value with no art. */
  art?: FilterArt[];
}

interface OptionListProps {
  label: string;
  /** Currently selected value serialized as string, '' means "no filter". */
  value: string;
  allLabel: string;
  options: FilterOption[];
  disabled?: boolean;
  onChange: (value: string) => void;
}

/**
 * A "all / one of N" dropdown that can put pictures inside its rows. A native
 * <select> cannot: an <option> holds text and nothing else, so the art of a race,
 * a class, a gender or a faction needs a control of our own — built on the
 * listbox pattern of WAI-ARIA, where the trigger keeps focus and the rows it
 * points at with aria-activedescendant are what the arrow keys move.
 *
 * Still no state of its own beyond which row the keyboard is on: the selected
 * value is a prop, and picking one only calls onChange, i.e. writes the URL.
 */
export function OptionList({ label, value, allLabel, options, disabled, onChange }: OptionListProps) {
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  // The row the keyboard is on. Separate from the value: the reader may walk the
  // list without choosing anything.
  const [active, setActive] = useState(0);

  // The "All" row is ours, not the caller's: every filter this replaces offered it
  // as its first option, and it is the one that clears the URL.
  const rows: FilterOption[] = [{ value: '', label: allLabel }, ...options];
  const selectedIndex = Math.max(
    0,
    rows.findIndex((row) => row.value === value),
  );
  const selected = rows[selectedIndex]!;
  // A catalog may arrive while the panel is open and change the rows; the index
  // the keyboard walks has to stay a row that exists.
  const activeIndex = Math.min(Math.max(active, 0), rows.length - 1);
  const activeRow = rows[activeIndex]!;

  const openPanel = () => {
    setActive(selectedIndex);
    setOpen(true);
  };

  const pick = (row: FilterOption) => {
    setOpen(false);
    onChange(row.value);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        // The first arrow opens the panel on the row that is already chosen, the
        // way a native select does; after that the rows wrap.
        event.preventDefault();
        if (!open) openPanel();
        else {
          const step = event.key === 'ArrowDown' ? 1 : -1;
          setActive((index) => (clamp(index, rows.length) + step + rows.length) % rows.length);
        }
        return;
      case 'Home':
      case 'End':
        if (!open) openPanel();
        else {
          event.preventDefault();
          setActive(event.key === 'Home' ? 0 : rows.length - 1);
        }
        return;
      case 'Enter':
      case ' ':
        // Closed, the button's own activation opens it. Open, the key has to pick
        // and must not also reach that activation, hence preventDefault.
        if (open) {
          event.preventDefault();
          pick(activeRow);
        }
        return;
      case 'Escape':
      case 'Tab':
        setOpen(false);
        return;
      default:
        // No letter jumping: the longest catalog here is ten races, and the
        // labels of the panel are visible while it is open.
        return;
    }
  };

  // Focus leaving the control — Tab, or a click on another one — closes the panel.
  // Closing on a lost focus (relatedTarget null, the page background) would be
  // nicer for the mouse, but the click that took the focus away lands first and
  // the row under it never fires, so a click outside closes on the next focus
  // change instead.
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (next !== null && !event.currentTarget.contains(next)) setOpen(false);
  };

  return (
    <div className="relative flex flex-col gap-1 text-xs text-slate-400" onBlur={onBlur}>
      <span id={fieldId}>{label}</span>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${fieldId}-list`}
        aria-labelledby={`${fieldId} ${fieldId}-value`}
        onClick={() => (open ? setOpen(false) : openPanel())}
        onKeyDown={onKeyDown}
        className="flex items-center gap-2 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100 hover:bg-slate-800 disabled:opacity-50"
      >
        <ArtSlot art={selected.art} />
        <span id={`${fieldId}-value`}>{selected.label}</span>
        <span aria-hidden className="text-slate-500">
          ▾
        </span>
      </button>

      {open ? (
        <div
          id={`${fieldId}-list`}
          role="listbox"
          aria-labelledby={fieldId}
          aria-activedescendant={`${fieldId}-option-${activeIndex}`}
          className="absolute top-full z-10 mt-1 flex max-h-80 w-max min-w-40 max-w-72 flex-col overflow-y-auto rounded border border-slate-700 bg-slate-900 py-1 shadow-lg shadow-slate-950/60"
        >
          {rows.map((row, index) => (
            <div
              key={row.value === '' ? 'all' : row.value}
              id={`${fieldId}-option-${index}`}
              role="option"
              aria-selected={index === selectedIndex}
              onClick={() => pick(row)}
              className={`flex cursor-pointer items-center gap-2 px-2 py-1 text-sm text-slate-100 ${
                index === activeIndex ? 'bg-slate-800' : 'hover:bg-slate-800/60'
              }`}
            >
              <ArtSlot art={row.art} />
              {row.label}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** The pictures of a row; art is decorative, so the text beside it is the label. */
function ArtSlot({ art }: { art: FilterArt[] | undefined }) {
  if (!art?.length) return null;
  return (
    <span className="flex shrink-0 items-center gap-1">
      {art.map((picture) => (
        <IdentityIcon key={picture.src} src={picture.src} pixels={picture.pixels} />
      ))}
    </span>
  );
}

function clamp(index: number, length: number): number {
  return Math.min(Math.max(index, 0), length - 1);
}
