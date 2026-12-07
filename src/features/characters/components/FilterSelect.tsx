interface FilterSelectProps {
  label: string;
  /** Currently selected value serialized as string, '' means "no filter". */
  value: string;
  allLabel: string;
  options: Array<{ value: string; label: string }>;
  disabled?: boolean;
  onChange: (value: string) => void;
}

// Generic "all / one of N" dropdown for the filter bar.
export function FilterSelect({ label, value, allLabel, options, disabled, onChange }: FilterSelectProps) {
  return (
    <label className="flex flex-col gap-1 text-xs text-slate-400">
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100 disabled:opacity-50"
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
