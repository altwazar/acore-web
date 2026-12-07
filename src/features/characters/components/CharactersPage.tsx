import { useClasses, useGenders, useRaces } from '../../catalog/use-catalog';
import { useCharacterList } from '../use-character-list';
import { ApiError } from '../../../shared/api/problem';
import { format, useLocale } from '../../../shared/i18n';
import {
  botsChoiceToIsBot,
  effectiveOrder,
  effectivePage,
  effectivePerPage,
  effectiveSort,
  hasActiveFilters,
  isBotToBotsChoice,
  toggleSort,
  withoutFilters,
  withFilter,
  withPage,
  type CharacterListSearch,
} from '../model';
import { BotsFilter } from './BotsFilter';
import { CharactersTable } from './CharactersTable';
import { DebouncedField } from './DebouncedField';
import { FilterSelect } from './FilterSelect';
import { Pagination } from './Pagination';

interface CharactersPageProps {
  search: CharacterListSearch;
  onSearchChange: (next: CharacterListSearch) => void;
}

// Composition root of the feature: hooks (URL in, data out) meet the
// presentational components. All interactivity funnels into onSearchChange,
// i.e. into the URL; nothing else holds state.
export function CharactersPage({ search, onSearchChange }: CharactersPageProps) {
  const { ui } = useLocale();
  const list = useCharacterList(search);
  const races = useRaces();
  const classes = useClasses();
  const genders = useGenders();

  // The API's genderName is a closed set (Male/Female) that it never localizes,
  // so the dictionary is looked up by that string; widened to Record to index it.
  const genderLabels: Record<string, string> = ui.characters.genderValues;

  const meta = list.data?.meta;
  const page = effectivePage(search);
  const perPage = meta?.perPage ?? effectivePerPage(search);
  const pages = meta ? Math.max(1, Math.ceil(meta.total / perPage)) : 1;

  return (
    <section aria-labelledby="characters-title" className="space-y-4">
      <h1 id="characters-title" className="text-xl font-semibold text-amber-200">
        {ui.characters.title}
      </h1>

      <div className="flex flex-wrap items-end gap-3">
        <DebouncedField
          label={ui.characters.search.label}
          placeholder={ui.characters.search.placeholder}
          value={search.name}
          onCommit={(name) => onSearchChange(withFilter(search, { name }))}
        />

        <FilterSelect
          label={ui.characters.filters.race}
          allLabel={ui.characters.filters.all}
          value={search.race !== undefined ? String(search.race) : ''}
          options={(races.data?.data ?? []).map((race) => ({
            value: String(race.code),
            label: race.name,
          }))}
          disabled={races.isPending}
          onChange={(value) =>
            onSearchChange(withFilter(search, { race: value === '' ? undefined : Number(value) }))
          }
        />

        <FilterSelect
          label={ui.characters.filters.class}
          allLabel={ui.characters.filters.all}
          value={search.class !== undefined ? String(search.class) : ''}
          options={(classes.data?.data ?? []).map((entry) => ({
            value: String(entry.code),
            label: entry.name,
          }))}
          disabled={classes.isPending}
          onChange={(value) =>
            onSearchChange(withFilter(search, { class: value === '' ? undefined : Number(value) }))
          }
        />

        {/* Gender codes come from /catalog/genders; its names are untranslated
            by the API, so the option labels use the frontend dictionary. */}
        <FilterSelect
          label={ui.characters.filters.gender}
          allLabel={ui.characters.filters.all}
          value={search.gender !== undefined ? String(search.gender) : ''}
          options={(genders.data?.data ?? []).map((entry) => ({
            value: String(entry.code),
            label: genderLabels[entry.name] ?? entry.name,
          }))}
          disabled={genders.isPending}
          onChange={(value) =>
            onSearchChange(withFilter(search, { gender: value === '' ? undefined : Number(value) }))
          }
        />

        <BotsFilter
          value={isBotToBotsChoice(search.isBot)}
          labels={ui.characters.bots}
          onChange={(choice) => onSearchChange(withFilter(search, { isBot: botsChoiceToIsBot(choice) }))}
        />

        <DebouncedField
          label={ui.characters.filters.guild}
          placeholder={ui.characters.filters.guildPlaceholder}
          value={search.guildName}
          onCommit={(guildName) => onSearchChange(withFilter(search, { guildName }))}
        />

        {hasActiveFilters(search) ? (
          <button
            type="button"
            onClick={() => onSearchChange(withoutFilters(search))}
            className="rounded border border-slate-700 bg-slate-900 px-3 py-1 text-sm text-slate-300 hover:bg-slate-800"
          >
            {ui.characters.filters.clear}
          </button>
        ) : null}
      </div>

      {list.isError ? (
        <div
          role="alert"
          className="rounded border border-red-900 bg-red-950/50 p-4 text-sm text-red-200"
        >
          <p>{list.error instanceof ApiError ? list.error.message : String(list.error)}</p>
          <button
            type="button"
            onClick={() => {
              void list.refetch();
            }}
            className="mt-2 rounded border border-red-800 bg-red-900/60 px-3 py-1 text-red-100 hover:bg-red-900"
          >
            {ui.common.retry}
          </button>
        </div>
      ) : null}

      {list.isPending ? (
        <p className="py-6 text-sm text-slate-400">{ui.common.loading}</p>
      ) : null}

      {list.data && list.data.data.length === 0 ? (
        <p className="py-6 text-sm text-slate-400">{ui.common.empty}</p>
      ) : null}

      {list.data && list.data.data.length > 0 ? (
        <div
          className={`overflow-x-auto transition-opacity ${list.isPlaceholderData ? 'opacity-60' : ''}`}
          aria-busy={list.isPlaceholderData}
        >
          <CharactersTable
            rows={list.data.data}
            labels={ui.characters.table}
            genderLabels={ui.characters.genderValues}
            botBadge={ui.characters.botBadge}
            guildless={ui.characters.guildless}
            sort={effectiveSort(search)}
            order={effectiveOrder(search)}
            onSort={(field) => onSearchChange(toggleSort(search, field))}
          />
        </div>
      ) : null}

      {meta ? (
        <Pagination
          page={page}
          pages={pages}
          total={meta.total}
          labels={ui.characters.pagination}
          format={format}
          onPage={(next) => onSearchChange(withPage(search, next))}
        />
      ) : null}
    </section>
  );
}
