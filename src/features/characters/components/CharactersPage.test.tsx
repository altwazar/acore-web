import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import charactersAll from '../../../test/fixtures/characters-all.json';
import problem400 from '../../../test/fixtures/problem-400.json';
import catalogClasses from '../../../test/fixtures/catalog-classes.json';
import catalogGenders from '../../../test/fixtures/catalog-genders.json';
import catalogGuilds from '../../../test/fixtures/catalog-guilds.json';
import catalogRaces from '../../../test/fixtures/catalog-races.json';
import { renderWithRouter } from '../../../test/render-with-router';
import { server } from '../../../test/server';
import type { CharacterCard } from '../dto';
import { characterListSearchSchema } from '../model';
import { CharactersPage } from './CharactersPage';

// A miniature of the API contract: filters, search, sorting and paging over
// the fixture, close enough for component-level integration tests.
const ALLIANCE_RACES = new Set([1, 3, 4, 7, 11]);
const HORDE_RACES = new Set([2, 5, 6, 8, 10]);

function installCatalogHandlers() {
  server.use(
    http.get('/api/v1/catalog/races', () => HttpResponse.json(catalogRaces)),
    http.get('/api/v1/catalog/classes', () => HttpResponse.json(catalogClasses)),
    http.get('/api/v1/catalog/genders', () => HttpResponse.json(catalogGenders)),
    http.get('/api/v1/catalog/guilds', () => HttpResponse.json(catalogGuilds)),
  );
}

function installFakeApi() {
  installCatalogHandlers();
  server.use(
    http.get('/api/v1/characters', ({ request }) => {
      const params = new URL(request.url).searchParams;
      let rows = [...(charactersAll.data as CharacterCard[])];
      const name = params.get('name');
      if (name) rows = rows.filter((c) => c.name.toLowerCase().includes(name.toLowerCase()));
      const race = params.get('race');
      if (race) rows = rows.filter((c) => String(c.race) === race);
      const klass = params.get('class');
      if (klass) rows = rows.filter((c) => String(c.class) === klass);
      const gender = params.get('gender');
      // '0' is falsy as a string only in JS terms if compared loosely; gender
      // codes start at 0, so this filter must not use the truthiness shortcut.
      if (gender !== null) rows = rows.filter((c) => String(c.gender) === gender);
      const faction = params.get('faction');
      // The server derives a faction from the race; an NPC race belongs to neither.
      if (faction === 'Alliance') rows = rows.filter((c) => ALLIANCE_RACES.has(c.race));
      if (faction === 'Horde') rows = rows.filter((c) => HORDE_RACES.has(c.race));
      const isBot = params.get('isBot');
      if (isBot === 'true') rows = rows.filter((c) => c.isBot);
      if (isBot === 'false') rows = rows.filter((c) => !c.isBot);
      const guildName = params.get('guildName');
      // The live filter is a case-insensitive substring, not a whole-name match.
      if (guildName)
        rows = rows.filter((c) =>
          (c.guild?.name ?? '').toLowerCase().includes(guildName.toLowerCase()),
        );

      const sort = params.get('sort') ?? 'id';
      const order = params.get('order') === 'desc' ? -1 : 1;
      rows.sort((a, b) => {
        const field = sort === 'guildName' ? 'guild' : sort;
        const pick = (c: CharacterCard): string | number => {
          switch (field) {
            case 'guild':
              return c.guild?.name ?? '';
            case 'id':
            case 'level':
            case 'race':
            case 'class':
            case 'gender':
              return c[field];
            case 'name':
              return c.name;
            case 'isBot':
              return c.isBot ? 1 : 0;
            default:
              return '';
          }
        };
        const av = pick(a);
        const bv = pick(b);
        const cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv));
        return cmp * order || a.id - b.id;
      });

      const page = Number(params.get('page') ?? 1);
      const perPage = Number(params.get('perPage') ?? 50);
      return HttpResponse.json({
        data: rows.slice((page - 1) * perPage, page * perPage),
        meta: { page, perPage, total: rows.length, locale: 'enUS', sort, order: params.get('order') ?? 'asc' },
      });
    }),
  );
}

function renderPage(search = characterListSearchSchema.parse({}), onSearchChange = vi.fn()) {
  // The table's names are links now, so the page renders inside the real router.
  renderWithRouter(<CharactersPage search={search} onSearchChange={onSearchChange} />, {
    path: '/characters',
  });
  return onSearchChange;
}

describe('CharactersPage', () => {
  it('renders the first page of the list with totals', async () => {
    installFakeApi();
    renderPage();
    await waitFor(() => expect(screen.getByText('58 found')).toBeInTheDocument());
    expect(screen.getAllByRole('row')).toHaveLength(51); // 50 data rows + header
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  });

  it('sorts by clicking a column header (URL is the only state)', async () => {
    installFakeApi();
    const onSearchChange = renderPage();
    await waitFor(() => expect(screen.getByText('58 found')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Level/i }));
    expect(onSearchChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: 'level', order: 'asc' }),
    );
  });

  it('applies the bots segment to the URL state', async () => {
    installFakeApi();
    const onSearchChange = renderPage();
    await waitFor(() => expect(screen.getByText('58 found')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Bots only' }));
    expect(onSearchChange).toHaveBeenLastCalledWith(expect.objectContaining({ isBot: 'true' }));
  });

  it('applies the gender list to the URL state, keeping 0 as a real filter', async () => {
    installFakeApi();
    const onSearchChange = renderPage(characterListSearchSchema.parse({ page: 3 }));
    await waitFor(() => expect(screen.getByText('58 found')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Gender All' }));
    fireEvent.click(screen.getByRole('option', { name: 'Male' }));
    expect(onSearchChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ gender: 0, page: undefined }),
    );
  });

  it('draws the two faces of a race and the crest of a class in the lists', async () => {
    installFakeApi();
    renderPage();
    await waitFor(() => expect(screen.getByText('58 found')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Race All' }));
    const nightElf = screen.getByRole('option', { name: 'NightElf' });
    // Both faces of the race, the man first: the picture says no gender.
    expect([...nightElf.querySelectorAll('img')].map((img) => img.getAttribute('src'))).toEqual([
      '/images/wow/icons/small/race_nightelf_male.jpg',
      '/images/wow/icons/small/race_nightelf_female.jpg',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Race All' }));

    fireEvent.click(screen.getByRole('button', { name: 'Class All' }));
    expect(
      screen.getByRole('option', { name: 'DeathKnight' }).querySelector('img'),
    ).toHaveAttribute('src', '/images/wow/icons/small/class_deathknight.jpg');
  });

  it('applies the faction segment to the URL state, All leaving it empty', async () => {
    installFakeApi();
    const onSearchChange = renderPage();
    await waitFor(() => expect(screen.getByText('58 found')).toBeInTheDocument());
    const segment = screen.getByRole('group', { name: 'Faction' });
    expect(within(segment).getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(within(segment).getByRole('button', { name: 'Horde' }));
    expect(onSearchChange).toHaveBeenLastCalledWith(expect.objectContaining({ faction: 'Horde' }));
    // The default of the contract is not a narrowing: it leaves no word in the URL.
    fireEvent.click(within(segment).getByRole('button', { name: 'All' }));
    expect(onSearchChange).toHaveBeenLastCalledWith(expect.objectContaining({ faction: undefined }));
  });

  it('reads a faction deep link back into the segment and narrows the list', async () => {
    installFakeApi();
    renderPage(characterListSearchSchema.parse({ faction: 'Horde' }));
    await waitFor(() => expect(screen.getByText('36 found')).toBeInTheDocument());
    const segment = screen.getByRole('group', { name: 'Faction' });
    expect(within(segment).getByRole('button', { name: 'Horde' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(segment).getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    // A faction is a filter like any other: it offers to be cleared.
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
  });

  it('leaves a faction and a race that cannot meet to the API', async () => {
    // Horde + NightElf is a valid request the server answers with an empty page;
    // the page does not rewrite either filter to invent an explanation.
    installFakeApi();
    renderPage(characterListSearchSchema.parse({ faction: 'Horde', race: 4 }));
    await waitFor(() => expect(screen.getByText('Nothing found')).toBeInTheDocument());
    expect(screen.queryByRole('row')).not.toBeInTheDocument();
  });

  it('offers the guild directory as suggestions for the guild field', async () => {
    installFakeApi();
    renderPage();
    await waitFor(() => expect(screen.getByText('58 found')).toBeInTheDocument());
    // Scoped by the input's own list attribute, so a suggestion list of another
    // test on the same page cannot be mistaken for this one.
    const list = await waitFor(() => {
      const id = screen.getByLabelText('Guild').getAttribute('list');
      expect(id).toBe('guild-options');
      const element = document.getElementById(id as string);
      expect(element?.tagName).toBe('DATALIST');
      expect(element?.querySelectorAll('option')).toHaveLength(21); // the 21 seeded guilds
      return element as HTMLElement;
    });
    expect(list.querySelector('option[value="Sturgeon Empire"]')).not.toBeNull();
  });

  it('keeps the guild field a plain box when the directory fails', async () => {
    // The filter is the API's job, the directory only suggests: its failure must
    // neither break the list nor hide the field. The body is the 500 problem the
    // guilds handler answers (internal/guilds/handler.go), details stay server side.
    server.use(
      http.get('/api/v1/catalog/races', () => HttpResponse.json(catalogRaces)),
      http.get('/api/v1/catalog/classes', () => HttpResponse.json(catalogClasses)),
      http.get('/api/v1/catalog/genders', () => HttpResponse.json(catalogGenders)),
      http.get('/api/v1/catalog/guilds', () =>
        HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Internal Server Error',
            status: 500,
            detail: 'Справочник гильдий недоступен, попробуйте позже',
            instance: '/api/v1/catalog/guilds',
          },
          { status: 500, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
      http.get('/api/v1/characters', ({ request }) => {
        const params = new URL(request.url).searchParams;
        const term = params.get('guildName');
        const rows = (charactersAll.data as CharacterCard[]).filter((c) =>
          term ? (c.guild?.name ?? '').toLowerCase().includes(term.toLowerCase()) : true,
        );
        return HttpResponse.json({
          data: rows.slice(0, 50),
          meta: {
            page: 1,
            perPage: 50,
            total: rows.length,
            locale: 'enUS',
            sort: 'id',
            order: 'asc',
          },
        });
      }),
    );
    renderPage(characterListSearchSchema.parse({ guildName: 'sturg' }));
    await waitFor(() => expect(screen.getByText('2 found')).toBeInTheDocument());
    expect(screen.getByLabelText('Guild')).toHaveValue('sturg');
    // Nothing to suggest, so the input does not point at an empty datalist...
    expect(document.getElementById('guild-options')).toBeNull();
    // ...and the failed directory is not the list's error: no alert, the rows are there.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });

  it('filters by a partial guild term, ignoring case (URL deep link)', async () => {
    installFakeApi();
    renderPage(characterListSearchSchema.parse({ guildName: 'STURG' }));
    // 'STURG' is not a guild name: only a substring filter finds Sturgeon Empire.
    await waitFor(() => expect(screen.getByText('2 found')).toBeInTheDocument());
    expect(screen.getAllByRole('row')).toHaveLength(3); // 2 data rows + header
    // Both rows carry the same guild: the term matched the name, not an exact one.
    expect(screen.getAllByRole('cell', { name: 'Sturgeon Empire' })).toHaveLength(2);
  });

  it('shows the empty state when a search matches nothing', async () => {    installFakeApi();
    renderPage(characterListSearchSchema.parse({ name: 'zzzz-no-such-name' }));
    await waitFor(() => expect(screen.getByText('Nothing found')).toBeInTheDocument());
    expect(screen.queryByRole('row')).not.toBeInTheDocument();
  });

  it('shows the API problem detail and a retry button on failure', async () => {
    installCatalogHandlers();
    server.use(
      http.get('/api/v1/characters', () =>
        HttpResponse.json(problem400, {
          status: 400,
          headers: { 'content-type': 'application/problem+json' },
        }),
      ),
    );
    renderPage();
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText(/perPage/)).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('offers clear-filters only when filters are active', async () => {
    installFakeApi();
    renderPage();
    await waitFor(() => expect(screen.getByText('58 found')).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();

    renderPage(characterListSearchSchema.parse({ race: '4' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument());
  });
});
