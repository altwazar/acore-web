import { useState } from 'react';

interface DebouncedFieldProps {
  label: string;
  placeholder: string;
  /** Current committed value from the URL search params (undefined = unset). */
  value: string | undefined;
  /** Called with the trimmed term, or undefined when the field is emptied. */
  onCommit: (value: string | undefined) => void;
  /**
   * id of the <datalist> rendered below, i.e. the suggestions this field
   * offers. Without it (or with empty options) no datalist is rendered and the
   * input stays a plain text box.
   */
  listId?: string;
  /** Suggestion labels; the browser matches them as a substring, case-insensitively. */
  options?: readonly string[];
}

const COMMIT_DELAY_MS = 300;

// Text input that commits its trimmed value to the URL after a short pause.
// The committed prop is the source of truth: a local draft exists only while
// the user is typing, so external resets (clear filters, back button) show up
// without effects, refs or re-committing. A draft that races an external
// change re-commits its own text on the timer — the last edit wins.
export function DebouncedField({
  label,
  placeholder,
  value,
  onCommit,
  listId,
  options,
}: DebouncedFieldProps) {
  const [draft, setDraft] = useState<string | undefined>(undefined);
  const [timer, setTimer] = useState<ReturnType<typeof setTimeout> | undefined>(undefined);
  // What the last keystrokes were built on; when the prop moves away from it,
  // the change came from outside (clear filters, back button) and the draft —
  // already flushed or stale — must not shadow the new prop.
  const [baseline, setBaseline] = useState<string | undefined>(value);

  if (baseline !== value) {
    setBaseline(value);
    setDraft(undefined);
  }

  // The list attribute and the <datalist> are one promise: offer it only when
  // there is something to suggest, so the input never points at a missing id.
  const datalistId = listId && options && options.length > 0 ? listId : undefined;

  const commit = (next: string) => {
    clearTimeout(timer);
    setTimer(setTimeout(() => onCommit(next.trim() || undefined), COMMIT_DELAY_MS));
  };

  return (
    <label className="flex flex-col gap-1 text-xs text-slate-400">
      {label}
      <input
        type="text"
        value={draft ?? value ?? ''}
        placeholder={placeholder}
        list={datalistId}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          commit(next);
        }}
        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
      />
      {/* A native autocomplete list: matching it is the browser's job, and the
          match is a substring of the label, case-insensitive — the same rule the
          API's ?guildName= filter applies, so a suggested label always matches. */}
      {listId && options && options.length > 0 ? (
        <datalist id={listId}>
          {options.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      ) : null}
    </label>
  );
}
