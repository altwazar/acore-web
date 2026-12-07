import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import charactersAll from '../../../test/fixtures/characters-all.json';
import { CharacterCardSchema } from '../dto';
import type { SortField, SortOrder } from '../model';
import { CharactersTable } from './CharactersTable';

const rows = charactersAll.data.map((row) => CharacterCardSchema.parse(row));

const labels = {
  id: 'ID',
  name: 'Name',
  level: 'Level',
  gender: 'Gender',
  race: 'Race',
  class: 'Class',
  guild: 'Guild',
};

const genderLabels = { Male: 'Male', Female: 'Female' };

function renderTable(sort: SortField = 'id', order: SortOrder = 'asc', onSort = vi.fn()) {
  render(
    <CharactersTable
      rows={rows.slice(0, 3)}
      labels={labels}
      genderLabels={genderLabels}
      botBadge="bot"
      guildless="—"
      sort={sort}
      order={order}
      onSort={onSort}
    />,
  );
  return onSort;
}

describe('CharactersTable', () => {
  it('renders one row per card with class and race accents', () => {
    renderTable();
    // First fixture row: Tatasia, Blood Elf, Paladin, in a guild.
    expect(screen.getByText('Tatasia')).toBeInTheDocument();
    expect(screen.getByText('BloodElf')).toHaveClass('text-red-400'); // Horde race
    expect(screen.getByText('Paladin')).toHaveStyle({ color: '#f48cba' });
    expect(screen.getByText('Brotherhood of Twilight')).toBeInTheDocument();
  });

  it('marks bots and uses the placeholder for guildless cards', () => {
    const guildless = rows.filter((c) => c.guild === undefined).slice(0, 1);
    render(
      <CharactersTable
        rows={guildless}
        labels={labels}
        genderLabels={genderLabels}
        botBadge="bot"
        guildless="—"
        sort="id"
        order="asc"
        onSort={vi.fn()}
      />,
    );
    // The badge shows on this guildless fixture row; the guild cell shows the placeholder.
    expect(screen.getByText('bot')).toBeInTheDocument();
    const row = screen.getByText('Oreruk').closest('tr');
    expect(row?.lastElementChild?.textContent).toBe('—');
  });

  it('renders the gender column using the localized labels', () => {
    renderTable();
    // Fixture genders are localized via genderLabels; the column exists and is sortable.
    expect(screen.getByRole('columnheader', { name: /Gender/i })).toHaveAttribute('aria-sort', 'none');
    expect(screen.getAllByText('Male').length).toBeGreaterThan(0);
  });

  it('exposes the active sort column via aria-sort and calls back on click', () => {
    const onSort = renderTable('name', 'desc');
    const nameHeader = screen.getByRole('columnheader', { name: /Name/i });
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    const levelHeader = screen.getByRole('columnheader', { name: /Level/i });
    expect(levelHeader).toHaveAttribute('aria-sort', 'none');
    levelHeader.querySelector('button')?.click();
    expect(onSort).toHaveBeenCalledWith('level');
  });
});
