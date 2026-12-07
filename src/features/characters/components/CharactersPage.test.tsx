import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '../../../app-providers';
import charactersAll from '../../../test/fixtures/characters-all.json';
import problem400 from '../../../test/fixtures/problem-400.json';
import catalogClasses from '../../../test/fixtures/catalog-classes.json';
import catalogGenders from '../../../test/fixtures/catalog-genders.json';
import catalogRaces from '../../../test/fixtures/catalog-races.json';
import { server } from '../../../test/server';
import { LocaleProvider } from '../../../shared/i18n';
import type { CharacterCard } from '../dto';
import { characterListSearchSchema } from '../model';
import { CharactersPage } from './CharactersPage';

// A miniature of the API contract: filters, search, sorting and paging over
// the fixture, close enough for component-level integration tests.
function installFakeApi() {
  server.use(
    http.get('/api/v1/catalog/races', () => HttpResponse.json(catalogRaces)),
    http.get('/api/v1/catalog/classes', () => HttpResponse.json(catalogClasses)),
    http.get('/api/v1/catalog/genders', () => HttpResponse.json(catalogGenders)),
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
      const isBot = params.get('isBot');
      if (isBot === 'true') rows = rows.filter((c) => c.isBot);
      if (isBot === 'false') rows = rows.filter((c) => !c.isBot);
      const guildName = params.get('guildName');
      if (guildName) rows = rows.filter((c) => c.guild?.name === guildName);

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
  const client = createTestQueryClient();
  render(
    <LocaleProvider>
      <QueryClientProvider client={client}>
        <CharactersPage search={search} onSearchChange={onSearchChange} />
      </QueryClientProvider>
    </LocaleProvider>,
  );
  return onSearchChange;
}

describe('CharactersPage', () => {
  it('renders the first page of the list with totals', async () => {
    installFakeApi();
    renderPage();
    await waitFor(() => expect(screen.getByText('51 found')).toBeInTheDocument());
    expect(screen.getAllByRole('row')).toHaveLength(51); // 50 data rows + header
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  });

  it('sorts by clicking a column header (URL is the only state)', async () => {
    installFakeApi();
    const onSearchChange = renderPage();
    await waitFor(() => expect(screen.getByText('51 found')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Level/i }));
    expect(onSearchChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: 'level', order: 'asc' }),
    );
  });

  it('applies the bots segment to the URL state', async () => {
    installFakeApi();
    const onSearchChange = renderPage();
    await waitFor(() => expect(screen.getByText('51 found')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Bots only' }));
    expect(onSearchChange).toHaveBeenLastCalledWith(expect.objectContaining({ isBot: 'true' }));
  });

  it('applies the gender select to the URL state, keeping 0 as a real filter', async () => {
    installFakeApi();
    const onSearchChange = renderPage(characterListSearchSchema.parse({ page: 3 }));
    await waitFor(() => expect(screen.getByText('51 found')).toBeInTheDocument());
    const genderSelect = screen.getByRole('combobox', { name: 'Gender' });
    expect(within(genderSelect).getByRole('option', { name: 'Male' })).toBeInTheDocument();
    fireEvent.change(genderSelect, { target: { value: '0' } });
    expect(onSearchChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ gender: 0, page: undefined }),
    );
  });

  it('shows the empty state when a search matches nothing', async () => {
    installFakeApi();
    renderPage(characterListSearchSchema.parse({ name: 'zzzz-no-such-name' }));
    await waitFor(() => expect(screen.getByText('Nothing found')).toBeInTheDocument());
    expect(screen.queryByRole('row')).not.toBeInTheDocument();
  });

  it('shows the API problem detail and a retry button on failure', async () => {
    server.use(
      http.get('/api/v1/characters', () =>
        HttpResponse.json(problem400, {
          status: 400,
          headers: { 'content-type': 'application/problem+json' },
        }),
      ),
      http.get('/api/v1/catalog/races', () => HttpResponse.json(catalogRaces)),
      http.get('/api/v1/catalog/classes', () => HttpResponse.json(catalogClasses)),
      http.get('/api/v1/catalog/genders', () => HttpResponse.json(catalogGenders)),
    );
    renderPage();
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText(/perPage/)).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('offers clear-filters only when filters are active', async () => {
    installFakeApi();
    renderPage();
    await waitFor(() => expect(screen.getByText('51 found')).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();

    renderPage(characterListSearchSchema.parse({ race: '4' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument());
  });
});
