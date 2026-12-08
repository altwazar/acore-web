import { useState } from 'react';
import { format, type Locale } from '../../../shared/i18n';
import { formatNumber } from '../../../shared/format/numbers';
import { dominantTree, resolveSpec, treeLabel } from '../model';
import type { TalentSpec, TalentSpecBit } from '../dto';
import { Code, Note, Panel, StatList, TableHead } from './StatList';

interface CharacterTalentsPanelProps {
  // Builds the character can open, already filled in by model.ts: an unlocked
  // second build with nothing spent in it is here as a build of zero points.
  specs: TalentSpec[];
  // The build the character stands in — undefined when the server did not name
  // one, which is the case for every single-build character.
  active: TalentSpecBit | undefined;
  labels: {
    builds: string;
    build: string;
    active: string;
    spec: string;
    tree: string;
    points: string;
    open: string;
  };
  locale: Locale;
}

// Two builds, one screen: the switcher picks which one to read, defaulting to the
// build the character actually stands in. The choice lives in this component, not
// in the URL — it changes nothing but what is shown of data already fetched, and
// leaving the tab resets it.
export function CharacterTalentsPanel({ specs, active, labels, locale }: CharacterTalentsPanelProps) {
  const [selected, setSelected] = useState<TalentSpecBit | null>(null);
  const choice = resolveSpec(selected, specs, active);
  const build = specs.find((s) => s.spec === choice.spec);
  const trees = [...(build?.trees ?? [])].sort((left, right) => left.tab - right.tab);
  const specTree = build ? dominantTree(build) : undefined;

  const buildLabel = (bit: TalentSpecBit) => format(labels.build, { n: bit });

  return (
    <div className="space-y-3">
      {specs.length > 1 ? (
        <div role="group" aria-label={labels.builds} className="flex flex-wrap gap-1">
          {specs.map((s) => {
            const shown = s.spec === choice.spec;
            return (
              <button
                key={s.spec}
                type="button"
                aria-pressed={shown}
                onClick={() => setSelected(s.spec)}
                className={
                  shown
                    ? 'rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-amber-300'
                    : 'rounded border border-slate-800 px-3 py-1.5 text-sm text-slate-400 hover:text-amber-200'
                }
              >
                {buildLabel(s.spec)}
                {/* The word belongs to the build, not to the button pressing it,
                    and only the server knows which one it is. */}
                {s.spec === choice.active ? <Note>{labels.active}</Note> : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {specTree ? (
        <StatList items={[{ label: labels.spec, value: treeLabel(specTree) }]} />
      ) : null}

      {build ? (
        <Panel title={`${buildLabel(build.spec)} · ${formatNumber(build.points, locale)} ${labels.points}`}>
          {trees.length > 0 ? (
            <table className="w-full border-collapse text-sm">
              <TableHead
                columns={[{ label: labels.tree }, { label: labels.points, numeric: true }]}
              />
              <tbody>
                {trees.map((tree) => (
                  <tr key={tree.tab} className="border-b border-slate-800/60">
                    <td className="py-1.5 pr-3">{tree.treeName ?? <Code value={tree.tab} />}</td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">
                      {formatNumber(tree.points, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            // The server drops a build that spent no point anywhere, so an empty
            // build on the screen is one it unlocked and told us about — the
            // absence of rows is the fact, and the line states it.
            <p className="py-1.5 text-sm text-slate-400">{labels.open}</p>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
