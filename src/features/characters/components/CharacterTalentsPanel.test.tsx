import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import characterFull from '../../../test/fixtures/character-full.json';
import characterGuildLeader from '../../../test/fixtures/character-guild-leader.json';
import { TalentsSummarySchema } from '../dto';
import { CharacterTalentsPanel } from './CharacterTalentsPanel';

const labels = { total: 'Talents learned', tree: 'Tree', spells: 'Spells' };

function renderTalents(talents: unknown) {
  render(<CharacterTalentsPanel talents={TalentsSummarySchema.parse(talents)} labels={labels} locale="enUS" />);
}

describe('CharacterTalentsPanel', () => {
  it('shows the total and the count of every tree', () => {
    renderTalents(characterFull.data.talents);
    expect(screen.getByText('Talents learned')).toBeInTheDocument();
    // Tatasia is a Paladin: 28 talents over the two trees of the class.
    expect(screen.getByRole('row', { name: /Protection/ }).textContent).toContain('21');
    expect(screen.getByRole('row', { name: /Retribution/ }).textContent).toContain('7');
  });

  it('orders the trees by the tab number the database holds', () => {
    renderTalents({
      total: 9,
      trees: [
        { tab: 2, treeName: 'Retribution', spells: 8 },
        { tab: 1, treeName: 'Protection', spells: 1 },
      ],
    });
    const rows = screen.getAllByRole('row').slice(1).map((row) => row.textContent);
    expect(rows[0]).toContain('Protection');
    expect(rows[1]).toContain('Retribution');
  });

  it('shows the tab code of a tree the dictionary does not know', () => {
    renderTalents({ total: 4, trees: [{ tab: 3, spells: 4 }] });
    expect(screen.getByRole('row', { name: /3/ })).toBeInTheDocument();
  });

  it('shows only the total when the card answers no trees', () => {
    renderTalents({ total: 51 });
    expect(screen.getByText('51')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('prints the tree names the answer sends', () => {
    renderTalents(characterGuildLeader.data.talents);
    expect(screen.getByText('Protection')).toBeInTheDocument();
    expect(screen.getByText('Retribution')).toBeInTheDocument();
  });
});
