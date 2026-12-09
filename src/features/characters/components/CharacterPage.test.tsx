import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import characterFull from '../../../test/fixtures/character-full.json';
import characterPlain from '../../../test/fixtures/character-plain.json';
import characterArenaTeams from '../../../test/fixtures/character-arena-teams.json';
import characterTalentsTatasia from '../../../test/fixtures/character-talents-tatasia.json';
import catalogEquipmentSlots from '../../../test/fixtures/catalog-equipment-slots.json';
import talentTreesPaladin from '../../../test/fixtures/talent-trees-paladin.json';
import equipmentEmpty from '../../../test/fixtures/character-equipment-empty.json';
import equipmentEnchanted from '../../../test/fixtures/character-equipment-enchanted.json';
import problem404 from '../../../test/fixtures/problem-404.json';
import { renderWithRouter } from '../../../test/render-with-router';
import { server } from '../../../test/server';
import { CharacterPage } from './CharacterPage';

// The card of the fixture answers under the name typed in the URL, so the tests
// below read like the page the user opens.
function installCard(body: Record<string, unknown>) {
  server.use(http.get('/api/v1/characters/by-name/:name', () => HttpResponse.json(body)));
}

// The two requests of the gear tab, counted: the page asks for them only while the
// tab is the one the URL names.
function installGear(body: Record<string, unknown>, calls: { gear: number; slots: number }) {
  server.use(
    http.get('/api/v1/characters/by-name/:name/equipment', () => {
      calls.gear += 1;
      return HttpResponse.json(body);
    }),
    http.get('/api/v1/catalog/equipment-slots', () => {
      calls.slots += 1;
      return HttpResponse.json(catalogEquipmentSlots);
    }),
  );
}

function renderPage(
  name: string,
  search: { tab?: 'overview' | 'arena' | 'talents' | 'equipment' | 'skills' } = {},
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

  it('offers every tab of a card that carries every block', async () => {
    installCard(characterFull);
    renderPage('Tatasia');
    // The gear tab joins the four blocks of the card: its data comes from another
    // endpoint, so the card cannot know whether it is empty and does not hide it.
    await waitFor(() => expect(screen.getAllByRole('tab')).toHaveLength(5));
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Talents' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Equipment' })).toBeInTheDocument();
  });

  it('offers only overview, equipment and skills for a card without the optional blocks', async () => {
    installCard(characterPlain);
    renderPage('Auction');
    await waitFor(() => expect(screen.getAllByRole('tab')).toHaveLength(3));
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
    await waitFor(() => expect(screen.getAllByRole('tab')).toHaveLength(5));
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

  it('asks for the gear only while the gear tab is the one the URL names', async () => {
    const calls = { gear: 0, slots: 0 };
    installCard(characterFull);
    installGear(equipmentEnchanted, calls);
    renderPage('Tatasia');
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: /Tatasia/ })).toBeInTheDocument(),
    );
    // The overview is on the screen; nobody has paid for the two requests of a tab
    // nobody opened.
    expect(calls).toEqual({ gear: 0, slots: 0 });
  });

  it('draws the gear of the tab the URL asks for', async () => {
    const calls = { gear: 0, slots: 0 };
    installCard(characterFull);
    installGear(equipmentEnchanted, calls);
    renderPage('Tatasia', { tab: 'equipment' });
    await waitFor(() => expect(screen.getByText('Planetary Helm')).toBeInTheDocument());
    expect(calls).toEqual({ gear: 1, slots: 1 });
    expect(screen.getByRole('tab', { name: 'Equipment' })).toHaveAttribute('aria-selected', 'true');
    // The slot dictionary labels the positions the character wears nothing in.
    expect(screen.getAllByRole('listitem')).toHaveLength(20);
    expect(screen.getByText('Tabard')).toBeInTheDocument();
    // Icons are paths of the local MPQ export, never data of the answer.
    expect(
      document.querySelector('img[src="/images/wow/icons/large/inv_helmet_130.jpg"]'),
    ).toBeInTheDocument();
  });

  it('says the character wears nothing when the gear answer is empty', async () => {
    installCard(characterPlain);
    installGear(equipmentEmpty, { gear: 0, slots: 0 });
    renderPage('Auction', { tab: 'equipment' });
    await waitFor(() => expect(screen.getByText('Nothing is equipped')).toBeInTheDocument());
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  // The two requests of the talents tab, counted: as with the gear, the page
  // asks for them only while the tab is the one the URL names.
  function installTalents(calls: { talents: number; trees: number }) {
    server.use(
      http.get('/api/v1/characters/by-name/:name/talents', () => {
        calls.talents += 1;
        return HttpResponse.json(characterTalentsTatasia);
      }),
      http.get('/api/v1/catalog/talent-trees', () => {
        calls.trees += 1;
        return HttpResponse.json(talentTreesPaladin);
      }),
    );
  }

  it('asks for the talents only while the talents tab is the one the URL names', async () => {
    const calls = { talents: 0, trees: 0 };
    installCard(characterFull);
    installTalents(calls);
    renderPage('Tatasia');
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: /Tatasia/ })).toBeInTheDocument(),
    );
    // The overview is on the screen; nobody has paid for a tab nobody opened.
    expect(calls).toEqual({ talents: 0, trees: 0 });
  });

  it('draws the three trees of the talents tab over the learned ranks', async () => {
    const calls = { talents: 0, trees: 0 };
    installCard(characterFull);
    installTalents(calls);
    renderPage('Tatasia', { tab: 'talents' });
    await waitFor(() => expect(screen.getByText('Build 1 · 71 Points')).toBeInTheDocument());
    expect(calls).toEqual({ talents: 1, trees: 1 });
    // One 50×50-cell backdrop per class tree, and every reference node on it.
    expect(document.querySelectorAll('div[data-tree]')).toHaveLength(3);
    expect(document.querySelectorAll('button[data-talent]')).toHaveLength(78);
    // The card's 71 points sit in Protection (53) and Retribution (18).
    expect(screen.getByRole('heading', { name: /Protection/ })).toHaveTextContent('(53 Points)');
    expect(
      screen.getByRole('button', { name: 'Anticipation — Rank 5 of 5' }),
    ).toBeInTheDocument();
  });

  it('keeps the summary table when the class reference cannot be had', async () => {
    installCard(characterFull);
    server.use(
      http.get('/api/v1/characters/by-name/:name/talents', () =>
        HttpResponse.json(characterTalentsTatasia),
      ),
      // The reference reads dbc tables on every request and can fail; the tab
      // falls back to the points the card itself carries rather than going blank.
      http.get('/api/v1/catalog/talent-trees', () => HttpResponse.json({}, { status: 500 })),
    );
    renderPage('Tatasia', { tab: 'talents' });
    await waitFor(() =>
      expect(screen.getByRole('row', { name: /Protection/ })).toHaveTextContent('53'),
    );
    expect(document.querySelectorAll('div[data-tree]')).toHaveLength(0);
  });

  it('names talents of a vanished character as missing, in our own words', async () => {
    installCard(characterFull);
    server.use(
      http.get(
        '/api/v1/characters/by-name/:name/talents',
        () =>
          HttpResponse.json(problem404, {
            status: 404,
            headers: { 'content-type': 'application/problem+json' },
          }),
      ),
      http.get('/api/v1/catalog/talent-trees', () => HttpResponse.json(talentTreesPaladin)),
    );
    renderPage('Tatasia', { tab: 'talents' });
    // The server's detail is Russian; the card answers with its own line.
    await waitFor(() => expect(screen.getByText('No such character')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('names gear that stopped existing as a missing character, in our own words', async () => {
    installCard(characterFull);
    server.use(
      http.get(
        '/api/v1/characters/by-name/:name/equipment',
        () =>
          HttpResponse.json(problem404, {
            status: 404,
            headers: { 'content-type': 'application/problem+json' },
          }),
      ),
      http.get('/api/v1/catalog/equipment-slots', () => HttpResponse.json(catalogEquipmentSlots)),
    );
    renderPage('Tatasia', { tab: 'equipment' });
    // The detail of the server is Russian; the card answers this state with its own
    // line, exactly as it does for the card itself.
    await waitFor(() => expect(screen.getByText('No such character')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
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
