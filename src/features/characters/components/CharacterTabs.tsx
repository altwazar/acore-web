import type { CharacterTab } from '../model';

interface CharacterTabsProps {
  tabs: Array<CharacterTab>;
  labels: Record<CharacterTab, string>;
  active: CharacterTab;
  onSelect: (tab: CharacterTab) => void;
}

// The tabs are buttons, not links: switching one is the page's own state, and the
// route writes it to the URL. Tabs the card has no data for are not rendered at
// all, so the page cannot offer a panel that would be empty. There is one panel on
// the screen at a time, which is why every tab points at the same id.
export function CharacterTabs({ tabs, labels, active, onSelect }: CharacterTabsProps) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1 border-b border-slate-800">
      {tabs.map((tab) => {
        const selected = tab === active;
        return (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`character-tab-${tab}`}
            aria-selected={selected}
            aria-controls="character-panel"
            onClick={() => onSelect(tab)}
            className={
              selected
                ? 'rounded-t border border-b-0 border-slate-700 bg-slate-900 px-3 py-2 text-sm font-medium text-amber-300'
                : 'rounded-t border border-b-0 border-transparent px-3 py-2 text-sm text-slate-400 hover:text-amber-200'
            }
          >
            {labels[tab]}
          </button>
        );
      })}
    </div>
  );
}
