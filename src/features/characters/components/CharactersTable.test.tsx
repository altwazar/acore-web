import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import charactersAll from '../../../test/fixtures/characters-all.json';
import { renderWithRouter } from '../../../test/render-with-router';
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

function renderTable(sort: SortField = 'id', order: SortOrder = 'asc', onSort = vi.fn()) {
  renderWithRouter(
    <CharactersTable
      rows={rows.slice(0, 3)}
      labels={labels}
      botBadge="bot"
      guildless="—"
      sort={sort}
      order={order}
      onSort={onSort}
    />,
    { path: '/characters' },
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
    renderWithRouter(
      <CharactersTable
        rows={guildless}
        labels={labels}
        botBadge="bot"
        guildless="—"
        sort="id"
        order="asc"
        onSort={vi.fn()}
      />,
      { path: '/characters' },
    );
    // The badge shows on this guildless fixture row; the guild cell shows the placeholder.
    expect(screen.getByText('bot')).toBeInTheDocument();
    const row = screen.getByText('Oreruk').closest('tr');
    expect(row?.lastElementChild?.textContent).toBe('—');
  });

  it('renders the gender column with the values the API sends', () => {
    renderTable();
    expect(screen.getByRole('columnheader', { name: /Gender/i })).toHaveAttribute('aria-sort', 'none');
    // Not a dictionary lookup: the fixture card Tatasia carries genderName 'Female'.
    const row = screen.getByRole('row', { name: /Tatasia/ });
    expect(within(row).getByText('Female')).toBeInTheDocument();
  });

  it('draws the identity art beside the words, without replacing them', () => {
    renderTable();
    // The first fixture row is Tatasia: level 80, female Blood Elf paladin, Horde.
    const row = screen.getByRole('row', { name: /Tatasia/ });
    expect(
      row.querySelector('img[src="/images/wow/icons/medium/chr_bloodelf_female_paladin04.jpg"]'),
    ).not.toBeNull();
    expect(row.querySelector('img[src="/images/wow/icons/medium/class_paladin.jpg"]')).not.toBeNull();
    expect(row.querySelector('img[src="/images/Icon/flags/flag-horde-medium.png"]')).not.toBeNull();
    // Every picture is decoration: the row still says what the API said.
    expect(within(row).getByText('BloodElf')).toBeInTheDocument();
    expect(within(row).getByText('Paladin')).toBeInTheDocument();
    expect(within(row).getByText('Female')).toBeInTheDocument();
    // A male Draenei of the same level is the other portrait of the same band.
    const other = screen.getByRole('row', { name: /Oreruk/ });
    expect(
      other.querySelector('img[src="/images/wow/icons/medium/chr_draenei_male_hunter04.jpg"]'),
    ).not.toBeNull();
    expect(other.querySelector('img[src="/images/Icon/flags/flag-alliance-medium.png"]')).not.toBeNull();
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
