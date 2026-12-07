import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import characterArenaTeams from '../../../test/fixtures/character-arena-teams.json';
import characterArenaRatings from '../../../test/fixtures/character-arena-ratings.json';
import { ArenaCardSchema } from '../dto';
import { CharacterArenaPanel } from './CharacterArenaPanel';

const labels = {
  teams: 'Arena teams',
  team: 'Team',
  bracket: 'Bracket',
  rating: 'Rating',
  captain: 'captain',
  personal: 'Personal ratings',
  mmr: 'MMR',
  maxMmr: 'Best MMR',
};

function renderArena(arena: unknown) {
  render(<CharacterArenaPanel arena={ArenaCardSchema.parse(arena)} labels={labels} locale="enUS" />);
}

// A bracket name or a rating can be said twice on the card, by the team and by the
// personal row, so the assertions read one table at a time.
function table(title: string) {
  return within(screen.getByRole('heading', { name: title }).closest('section')!);
}

describe('CharacterArenaPanel', () => {
  it('shows the teams with their brackets, ratings and captains', () => {
    renderArena(characterArenaTeams.data.arena);
    const teams = table('Arena teams');
    // Zanlatha: three teams, captain of two of them, the bracket word of the answer.
    expect(teams.getAllByRole('row').slice(1)).toHaveLength(3);
    expect(teams.getByText('Victorious')).toBeInTheDocument();
    expect(teams.getByText('1,976')).toBeInTheDocument();
    expect(teams.getAllByText('captain')).toHaveLength(2);
    expect(teams.getByRole('row', { name: /^Twix/ }).textContent).toContain('3v3');
  });

  it('shows the personal ratings of every bracket under the teams', () => {
    renderArena(characterArenaTeams.data.arena);
    const personal = table('Personal ratings');
    expect(personal.getAllByRole('row').slice(1)).toHaveLength(3);
    // Best rating of the 3v3 bracket of Zanlatha, higher than the team she plays in.
    expect(personal.getByRole('row', { name: /^3v3/ }).textContent).toContain('1,500');
    expect(personal.getByRole('row', { name: /^2v2/ }).textContent).toContain('1,614');
  });

  it('orders the personal ratings by bracket, not by the column of the database', () => {
    renderArena({
      brackets: [
        { slot: 2, bracket: '5v5', mmr: 1976, maxMmr: 1976 },
        { slot: 0, bracket: '2v2', mmr: 1614, maxMmr: 1614 },
        { slot: 1, bracket: '3v3', mmr: 1276, maxMmr: 1500 },
      ],
    });
    const order = table('Personal ratings')
      .getAllByRole('row')
      .slice(1)
      .map((row) => row.textContent);
    expect(order[0]).toContain('2v2');
    expect(order[1]).toContain('3v3');
    expect(order[2]).toContain('5v5');
  });

  it('shows only the personal ratings when the teams are gone', () => {
    renderArena(characterArenaRatings.data.arena);
    expect(screen.queryByRole('heading', { name: 'Arena teams' })).not.toBeInTheDocument();
    // Merinna: ratings of her own, no team to name.
    expect(table('Personal ratings').getByText('1,082')).toBeInTheDocument();
  });

  it('shows only the teams while they are not rated yet', () => {
    renderArena({ teams: characterArenaTeams.data.arena?.teams });
    expect(screen.getByRole('heading', { name: 'Arena teams' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Personal ratings' })).not.toBeInTheDocument();
  });

  it('shows the code of a bracket the dictionary does not know', () => {
    renderArena({
      teams: [{ id: 1, name: 'Unnamed Bracket', type: 7, rating: 100, isCaptain: false }],
    });
    // The number the database holds, not a word invented for it.
    const row = screen.getByRole('row', { name: /Unnamed Bracket/ });
    expect(row.textContent).toContain('Unnamed Bracket');
    expect(row.textContent).toContain('7');
    expect(row.textContent).toContain('100');
  });
});
