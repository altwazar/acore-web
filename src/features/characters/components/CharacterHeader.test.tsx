import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import characterFull from '../../../test/fixtures/character-full.json';
import characterPlain from '../../../test/fixtures/character-plain.json';
import characterGuildLeader from '../../../test/fixtures/character-guild-leader.json';
import { renderWithRouter } from '../../../test/render-with-router';
import { CharacterDetailResponseSchema } from '../dto';
import { CharacterHeader } from './CharacterHeader';

const info = {
  level: 'Level',
  race: 'Race',
  class: 'Class',
  gender: 'Gender',
  faction: 'Faction',
};
const guildLabels = { title: 'Guild', rank: 'Rank', leaderBadge: 'leader' };

function renderHeader(fixture: unknown) {
  renderWithRouter(
    <CharacterHeader
      detail={CharacterDetailResponseSchema.parse(fixture).data}
      info={info}
      guildLabels={guildLabels}
      botBadge="bot"
      guildless="—"
    />,
    { path: '/characters/whoever' },
  );
}

function search(href: string): [string, string][] {
  const url = new URL(href, 'http://localhost:5173');
  return [...url.searchParams.entries()];
}

// The guild line of the header: its link is the way to the list filtered by the
// exact name, and the rank word of the answer sits beside it.
function guildLine(): HTMLElement {
  const link = screen
    .getAllByRole('link')
    .find((anchor) => (anchor.getAttribute('href') ?? '').includes('guildName'));
  if (!link) throw new Error('the header has no link to the guild');
  return link.closest('dd')!;
}

describe('CharacterHeader', () => {
  it('prints the identity exactly as the answer names it', () => {
    renderHeader(characterFull);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tatasia');
    expect(screen.getByText('80')).toBeInTheDocument();
    expect(screen.getByText('Female')).toBeInTheDocument();
    expect(screen.getByText('Horde')).toBeInTheDocument();
    // A bot card says so, and the guild line carries the rank label of the answer.
    expect(screen.getByText('bot')).toBeInTheDocument();
    expect(guildLine().textContent).toContain('Veteran');
  });

  it('links every identity value to the list filtered by it', () => {
    renderHeader(characterFull);
    // hrefs are the URL of the list route with one filter: the codes of the answer.
    expect(screen.getByRole('link', { name: 'BloodElf' })).toHaveAttribute(
      'href',
      '/characters?race=10',
    );
    expect(screen.getByRole('link', { name: 'Paladin' })).toHaveAttribute(
      'href',
      '/characters?class=2',
    );
    expect(screen.getByRole('link', { name: 'Female' })).toHaveAttribute('href', '/characters?gender=1');
    expect(search(screen.getByRole('link', { name: 'Brotherhood of Twilight' }).getAttribute('href')!)).toEqual(
      [['guildName', 'Brotherhood of Twilight']],
    );
  });

  it('marks the leader of the guild', () => {
    renderHeader(characterGuildLeader);
    expect(guildLine().textContent).toContain('Guild Master');
    expect(screen.getByText('leader')).toBeInTheDocument();
    // A player account has no bot type, so no badge either.
    expect(screen.queryByText('bot')).not.toBeInTheDocument();
  });

  it('shows the dash for a character without a guild', () => {
    renderHeader(characterPlain);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Auction');
    expect(screen.getAllByRole('link')).toHaveLength(3); // race, class, gender only
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
