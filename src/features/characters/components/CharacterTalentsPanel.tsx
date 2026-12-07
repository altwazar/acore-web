import type { TalentsSummary } from '../dto';
import type { Locale } from '../../../shared/i18n';
import { formatNumber } from '../../../shared/format/numbers';
import { Code, Panel, StatList, TableHead } from './StatList';

interface CharacterTalentsPanelProps {
  talents: TalentsSummary;
  labels: { total: string; tree: string; spells: string };
  locale: Locale;
}

// The card answers with a summary, not with the learned spells: the total and the
// number of spells per tree. A tree whose name the dictionary does not have keeps
// its tab number.
export function CharacterTalentsPanel({ talents, labels, locale }: CharacterTalentsPanelProps) {
  const trees = [...(talents.trees ?? [])].sort((left, right) => left.tab - right.tab);

  return (
    <div className="space-y-3">
      <StatList
        items={[{ label: labels.total, value: formatNumber(talents.total, locale) }]}
      />

      {trees.length > 0 ? (
        <Panel title={labels.tree}>
          <table className="w-full border-collapse text-sm">
            <TableHead
              columns={[{ label: labels.tree }, { label: labels.spells, numeric: true }]}
            />
            <tbody>
              {trees.map((tree) => (
                <tr key={tree.tab} className="border-b border-slate-800/60">
                  <td className="py-1.5 pr-3">{tree.treeName ?? <Code value={tree.tab} />}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">
                    {formatNumber(tree.spells, locale)}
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
