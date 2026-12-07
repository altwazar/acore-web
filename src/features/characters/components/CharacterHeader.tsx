import type { CharacterDetail } from '../dto';
import { classColor } from '../class-colors';
import { CharactersLink } from './CharactersLink';
import { Note } from './StatList';

interface CharacterHeaderProps {
  detail: CharacterDetail;
  info: { level: string; race: string; class: string; gender: string; faction: string };
  guildLabels: { title: string; rank: string; leaderBadge: string };
  botBadge: string;
  guildless: string;
}

// The identity line of the page: the fields the row of the list was made of, plus
// what the card adds (faction, rank). Every value is the word the API sends; the
// links are the shortcut back to the list filtered by that value.
export function CharacterHeader({
  detail,
  info,
  guildLabels,
  botBadge,
  guildless,
}: CharacterHeaderProps) {
  return (
    <header className="space-y-2">
      {/* The id is the name of the landmark the page wraps everything in. */}
      <h1 id="character-title" className="text-2xl font-semibold" style={{ color: classColor(detail.className) }}>
        {detail.name}
        {detail.isBot ? <Note>{botBadge}</Note> : null}
      </h1>

      <dl className="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
        <Identity label={info.level}>
          <span className="tabular-nums">{detail.level}</span>
        </Identity>
        <Identity label={info.race}>
          <CharactersLink search={{ race: detail.race }}>{detail.raceName}</CharactersLink>
        </Identity>
        <Identity label={info.class}>
          <CharactersLink search={{ class: detail.class }}>{detail.className}</CharactersLink>
        </Identity>
        <Identity label={info.gender}>
          <CharactersLink search={{ gender: detail.gender }}>{detail.genderName}</CharactersLink>
        </Identity>
        {/* faction is derived from the race by the server and sent as a word. */}
        <Identity label={info.faction}>
          <span className={detail.faction === 'Horde' ? 'text-red-400' : 'text-sky-400'}>
            {detail.faction}
          </span>
        </Identity>
      </dl>

      <dl className="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
        <Identity label={guildLabels.title}>
          {detail.guild ? (
            <>
              {/* The exact name, so the substring filter of the list lands on this
                  guild (and on any other whose name contains it). */}
              <CharactersLink search={{ guildName: detail.guild.name }}>{detail.guild.name}</CharactersLink>
              <span className="ml-2 text-slate-400">
                {guildLabels.rank}{' '}
                {/* rankName is missing only when the member points at a rank row the
                    dictionary does not have; the number is the code we do know. */}
                {detail.guild.rankName ?? <span className="tabular-nums">{detail.guild.rank}</span>}
              </span>
              {detail.guild.isLeader ? <Note>{guildLabels.leaderBadge}</Note> : null}
            </>
          ) : (
            // The same dash the list shows for a character without a guild.
            <span aria-hidden className="text-slate-500">
              {guildless}
            </span>
          )}
        </Identity>
      </dl>
    </header>
  );
}

function Identity({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="text-slate-100">{children}</dd>
    </div>
  );
}
