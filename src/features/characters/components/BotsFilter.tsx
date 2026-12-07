import type { BotsChoice } from '../model';

interface BotsFilterProps {
  value: BotsChoice;
  labels: { all: string; bots: string; players: string };
  onChange: (value: BotsChoice) => void;
}

// Three-state control mapping the UI choice onto the API's ?isBot= parameter.
export function BotsFilter({ value, labels, onChange }: BotsFilterProps) {
  const options: Array<{ choice: BotsChoice; label: string }> = [
    { choice: 'all', label: labels.all },
    { choice: 'bots', label: labels.bots },
    { choice: 'players', label: labels.players },
  ];
  return (
    <div role="group" className="flex overflow-hidden rounded border border-slate-700">
      {options.map((option) => (
        <button
          key={option.choice}
          type="button"
          aria-pressed={value === option.choice}
          onClick={() => onChange(option.choice)}
          className={`px-3 py-1 text-sm ${
            value === option.choice
              ? 'bg-amber-400 font-medium text-slate-900'
              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
