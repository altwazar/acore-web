import { Link } from '@tanstack/react-router';
import { ApiError } from '../../../shared/api/problem';
import { useLocale } from '../../../shared/i18n';
import {
  isCharacterName,
  resolveTab,
  availableTabs,
  activeSpecOf,
  talentSpecs,
  type CharacterCardSearch,
  type CharacterTab,
} from '../model';
import { useCharacterCard } from '../use-character-card';
import { CharacterArenaPanel } from './CharacterArenaPanel';
import { CharacterHeader } from './CharacterHeader';
import { CharacterOverviewPanel } from './CharacterOverviewPanel';
import { CharacterSkillsPanel } from './CharacterSkillsPanel';
import { CharacterTalentsPanel } from './CharacterTalentsPanel';
import { CharacterTabs } from './CharacterTabs';

interface CharacterPageProps {
  // The name as it stands in the path, which is not necessarily the spelling of
  // the server: the lookup ignores case, and the header prints data.name.
  name: string;
  search: CharacterCardSearch;
  onTabChange: (tab: CharacterTab | undefined) => void;
}

// Composition root of the card: the hook reads the URL's name, the tab comes from
// the URL too, and every panel is a plain component fed with props.
export function CharacterPage({ name, search, onTabChange }: CharacterPageProps) {
  const { ui, locale } = useLocale();
  const card = useCharacterCard(name);

  const detail = card.data;
  const tabs = detail ? availableTabs(detail) : [];
  const active = resolveTab(search.tab, tabs);
  // A name the API cannot answer is not asked at all, and a query that was never
  // started is pending too — so the waiting line would lie about a request.
  const malformed = !isCharacterName(name);

  return (
    <section aria-labelledby="character-title" className="space-y-4">
      <Link
        to="/characters"
        className="text-sm text-slate-400 underline decoration-slate-600 underline-offset-4 hover:text-amber-300"
      >
        {ui.character.back}
      </Link>

      {detail ? (
        <CharacterHeader
          detail={detail}
          info={ui.character.info}
          guildLabels={ui.character.guild}
          botBadge={ui.character.bot.badge}
          guildless={ui.characters.guildless}
        />
      ) : null}

      {!malformed ? null : (
        <p role="alert" className="text-sm text-red-200">
          {ui.character.invalidName}
        </p>
      )}

      {card.isError ? (
        <div
          role="alert"
          className="rounded border border-red-900 bg-red-950/50 p-4 text-sm text-red-200"
        >
          {/* A 404 here means the name is well-formed but absent from the database,
              which is a state of the page rather than a failure of the request. */}
          <p>
            {card.error instanceof ApiError && card.error.status === 404
              ? ui.character.notFound
              : card.error instanceof ApiError
                ? card.error.message
                : String(card.error)}
          </p>
          <button
            type="button"
            onClick={() => {
              void card.refetch();
            }}
            className="mt-2 rounded border border-red-800 bg-red-900/60 px-3 py-1 text-red-100 hover:bg-red-900"
          >
            {ui.common.retry}
          </button>
        </div>
      ) : null}

      {card.isPending && !malformed ? (
        <p className="py-6 text-sm text-slate-400">{ui.common.loading}</p>
      ) : null}

      {detail ? (
        <>
          <CharacterTabs
            tabs={tabs}
            labels={ui.character.tabs}
            active={active}
            onSelect={(tab) => onTabChange(tab)}
          />
          <div
            role="tabpanel"
            id="character-panel"
            aria-labelledby={`character-tab-${active}`}
            className="pt-1"
          >
            {active === 'overview' ? (
              <CharacterOverviewPanel
                detail={detail}
                info={ui.character.info}
                pvp={ui.character.pvp}
                bot={ui.character.bot}
                botTypeName={detail.botTypeName}
                units={ui.common.units}
                locale={locale}
              />
            ) : null}
            {active === 'arena' && detail.arena ? (
              <CharacterArenaPanel arena={detail.arena} labels={ui.character.arena} locale={locale} />
            ) : null}
            {active === 'talents' ? (
              <CharacterTalentsPanel
                specs={talentSpecs(detail)}
                active={activeSpecOf(detail)}
                labels={ui.character.talents}
                locale={locale}
              />
            ) : null}
            {active === 'skills' ? (
              <CharacterSkillsPanel skills={detail.skills} labels={ui.character.skills} />
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
