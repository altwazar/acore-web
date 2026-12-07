import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import characterFull from '../../../test/fixtures/character-full.json';
import characterPlain from '../../../test/fixtures/character-plain.json';
import characterArenaTeams from '../../../test/fixtures/character-arena-teams.json';
import problem404 from '../../../test/fixtures/problem-404.json';
import { renderWithRouter } from '../../../test/render-with-router';
import { server } from '../../../test/server';
import { CharacterPage } from './CharacterPage';

// The card of the fixture answers under the name typed in the URL, so the tests
// below read like the page the user opens.
function installCard(body: Record<string, unknown>) {
  server.use(http.get('/api/v1/characters/by-name/:name', () => HttpResponse.json(body)));
}

function renderPage(
  name: string,
  search: { tab?: 'overview' | 'arena' | 'talents' | 'skills' } = {},
) {
  const onTabChange = vi.fn();
  renderWithRouter(<CharacterPage name={name} search={search} onTabChange={onTabChange} />, {
    path: `/characters/${name}`,
  });
  return onTabChange;
}

describe('CharacterPage', () => {
  it('shows who the page is about, in the spelling of the server', async () => {
    installCard(characterFull);
    // The URL is case-insensitive, the heading is what the server calls her.
    renderPage('tatasia');
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: /Tatasia/ })).toBeInTheDocument(),
    );
    const guildLink = screen.getByRole('link', { name: 'Brotherhood of Twilight' });
    // The filter of the list is the exact name: the header test asserts the whole
    // href, here we only need to know the card points back at the guild.
    expect(new URL(guildLink.getAttribute('href')!, 'http://localhost:5173').searchParams.get('guildName')).toBe(
      'Brotherhood of Twilight',
    );
    expect(screen.getByRole('link', { name: 'BloodElf' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Paladin' })).toBeInTheDocument();
  });

  it('offers the four tabs of a card that carries every block', async () => {
    installCard(characterFull);
    renderPage('Tatasia');
    await waitFor(() => expect(screen.getAllByRole('tab')).toHaveLength(4));
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Talents' })).toBeInTheDocument();
  });

  it('offers only overview and skills for a card without the optional blocks', async () => {
    installCard(characterPlain);
    renderPage('Auction');
    await waitFor(() => expect(screen.getAllByRole('tab')).toHaveLength(2));
    expect(screen.getByRole('tab', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Skills' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Arena' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Talents' })).not.toBeInTheDocument();
  });

  it('writes the coins, the play time and the counters of the overview', async () => {
    installCard(characterFull);
    renderPage('Tatasia');
    // characters.money is one integer of copper and totaltime one of seconds; the
    // words of the units come from the message tree.
    await waitFor(() =>
      expect(screen.getByText('2049 gold 70 silver 12 copper')).toBeInTheDocument(),
    );
    expect(screen.getByText('3 d 14 h 50 m')).toBeInTheDocument();
    expect(screen.getByText('35,229')).toBeInTheDocument();
    expect(screen.getByText('RNDbot')).toBeInTheDocument();
  });

  it('hands the choice of a tab to the URL', async () => {
    installCard(characterArenaTeams);
    const onTabChange = renderPage('Zanlatha');
    await waitFor(() => expect(screen.getAllByRole('tab')).toHaveLength(4));
    fireEvent.click(screen.getByRole('tab', { name: 'Talents' }));
    expect(onTabChange).toHaveBeenCalledWith('talents');
    // Until the URL answers, the overview stays on the screen: it is the URL that
    // owns the tab, not this component.
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  });

  it('renders the panel of the tab the URL asks for', async () => {
    installCard(characterArenaTeams);
    renderPage('Zanlatha', { tab: 'arena' });
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Arena teams' })).toBeInTheDocument(),
    );
    expect(screen.getByRole('tab', { name: 'Arena' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toBeInTheDocument();
  });

  it('shows the overview when the URL asks for a tab the card has no data for', async () => {
    // The URL is not rewritten: the address of a shared link stays as it was.
    installCard(characterPlain);
    renderPage('Auction', { tab: 'arena' });
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true'),
    );
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'character-tab-overview');
  });

  it('names an unknown character as missing, in our own words', async () => {
    server.use(
      http.get(
        '/api/v1/characters/by-name/:name',
        () =>
          HttpResponse.json(problem404, {
            status: 404,
            headers: { 'content-type': 'application/problem+json' },
          }),
      ),
    );
    renderPage('Nosuchchar');
    // The server answers the detail of its problem document in Russian; the page
    // shows its own message for this state and keeps the detail for the others.
    await waitFor(() => expect(screen.getByText('No such character')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('answers a name that cannot exist without asking the API', async () => {
    let requested = false;
    server.use(
      http.get('/api/v1/characters/by-name/:name', () => {
        requested = true;
        return HttpResponse.json(characterFull);
      }),
    );
    renderPage('Ke!les');
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'A character name is one to twelve Latin letters',
      ),
    );
    expect(requested).toBe(false);
    // Nothing was fetched, so the page must not pretend to be waiting for it.
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });
});
