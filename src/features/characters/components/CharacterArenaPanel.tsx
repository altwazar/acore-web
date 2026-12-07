import type { ArenaCard } from '../dto';
import type { Locale } from '../../../shared/i18n';
import { formatNumber } from '../../../shared/format/numbers';
import { sortBrackets } from '../model';
import { Code, Note, Panel, TableHead } from './StatList';

interface CharacterArenaPanelProps {
  arena: ArenaCard;
  labels: {
    teams: string;
    team: string;
    bracket: string;
    rating: string;
    captain: string;
    personal: string;
    mmr: string;
    maxMmr: string;
  };
  locale: Locale;
}

// Two halves of one block, each shown when the answer has it: the teams the
// character plays on (with the rating of the team) and the personal ratings of the
// brackets, which outlive a disbanded team.
export function CharacterArenaPanel({ arena, labels, locale }: CharacterArenaPanelProps) {
  const teams = arena.teams ?? [];
  const brackets = sortBrackets(arena.brackets ?? []);

  return (
    <div className="space-y-3">
      {teams.length > 0 ? (
        <Panel title={labels.teams}>
          <table className="w-full border-collapse text-sm">
            <TableHead
              columns={[
                { label: labels.team },
                { label: labels.bracket },
                { label: labels.rating, numeric: true },
              ]}
            />
            <tbody>
              {teams.map((team) => (
                <tr key={team.id} className="border-b border-slate-800/60">
                  <td className="py-1.5 pr-3">
                    {team.name}
                    {team.isCaptain ? <Note>{labels.captain}</Note> : null}
                  </td>
                  <td className="py-1.5 pr-3">{team.bracket ?? <Code value={team.type} />}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">
                    {formatNumber(team.rating, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : null}

      {brackets.length > 0 ? (
        <Panel title={labels.personal}>
          <table className="w-full border-collapse text-sm">
            <TableHead
              columns={[
                { label: labels.bracket },
                { label: labels.mmr, numeric: true },
                { label: labels.maxMmr, numeric: true },
              ]}
            />
            <tbody>
              {brackets.map((entry) => (
                <tr key={entry.slot} className="border-b border-slate-800/60">
                  <td className="py-1.5 pr-3">{entry.bracket ?? <Code value={entry.slot} />}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">
                    {formatNumber(entry.mmr, locale)}
                  </td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">
                    {formatNumber(entry.maxMmr, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ) : null}
    </div>
  );
}
