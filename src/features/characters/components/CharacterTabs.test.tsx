import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CharacterTab } from '../model';
import { CharacterTabs } from './CharacterTabs';

const labels = {
  overview: 'Overview',
  arena: 'Arena',
  talents: 'Talents',
  equipment: 'Equipment',
  skills: 'Skills',
};

function renderTabs(tabs: CharacterTab[], active: CharacterTab = 'overview') {
  const onSelect = vi.fn();
  render(<CharacterTabs tabs={tabs} labels={labels} active={active} onSelect={onSelect} />);
  return onSelect;
}

describe('CharacterTabs', () => {
  it('renders exactly the tabs the card has data for', () => {
    renderTabs(['overview', 'skills']);
    expect(screen.getAllByRole('tab')).toHaveLength(2);
    expect(screen.queryByRole('tab', { name: 'Arena' })).not.toBeInTheDocument();
  });

  it('marks the active tab for a screen reader and reports the click', () => {
    const onSelect = renderTabs(['overview', 'arena', 'talents', 'skills'], 'talents');
    expect(screen.getByRole('tab', { name: 'Talents' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'false');
    fireEvent.click(screen.getByRole('tab', { name: 'Arena' }));
    expect(onSelect).toHaveBeenCalledWith('arena');
  });

  it('ties the active tab to the panel it controls', () => {
    renderTabs(['overview', 'arena'], 'arena');
    const tab = screen.getByRole('tab', { name: 'Arena' });
    expect(tab).toHaveAttribute('aria-controls', 'character-panel');
    expect(tab).toHaveAttribute('id', 'character-tab-arena');
  });
});
