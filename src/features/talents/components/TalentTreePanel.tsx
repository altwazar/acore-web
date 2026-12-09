import { useState } from 'react';
import { format, type Locale } from '../../../shared/i18n';
import { formatNumber } from '../../../shared/format/numbers';
import { resolveSpec } from '../../characters/model';
import type { TalentSpecBit } from '../../characters/dto';
import type { TalentBuild, TalentTreeCatalog } from '../dto';
import { spellTooltipFormat, specializationTree, unmatchedTalents } from '../model';
import { Note, Panel, StatList } from '../../characters/components/StatList';
import { TalentTree } from './TalentTree';

interface TalentTreePanelProps {
  // Builds the character can open, filled in by model.buildsToOffer: an
  // unlocked second build with nothing spent in it is here as a build of zero
  // points, and its trees render empty rather than being hidden.
  builds: TalentBuild[];
  // The build the character stands in — undefined when the server did not name
  // one, which is the case for every single-build character.
  active: TalentSpecBit | undefined;
  // The class' trees from /catalog/talent-trees, in tab order.
  trees: TalentTreeCatalog[];
  labels: {
    builds: string;
    build: string;
    active: string;
    spec: string;
    points: string;
    open: string;
    rankOf: string;
    unlearned: string;
    missing: string;
    // Joins the ends of a varying tooltip value ("263 to 325").
    range: string;
  };
  // Unit words for the `$d` durations of the tooltips (ui.common.units).
  units: { seconds: string; minutes: string; milliseconds: string };
  locale: Locale;
}

// The card's talent tab as the client draws it: every tree of the class at
// once, each learned node carrying its rank, each node's tooltip on hover.
// The build switcher is the same state the summary panel had — local, not in
// the URL, reset by leaving the tab.
export function TalentTreePanel({ builds, active, trees, labels, units, locale }: TalentTreePanelProps) {
  const [selected, setSelected] = useState<TalentSpecBit | null>(null);
  const choice = resolveSpec(selected, builds, active);
  const build = builds.find((b) => b.spec === choice.spec);
  const specTree = specializationTree(build, trees);
  // Learned rows the reference does not describe. The seed has none; if data
  // ever drifts, the points must be stated rather than vanish from the picture.
  const missing = unmatchedTalents(build, trees);
  // One renderer for every tooltip of the panel, shared by all trees.
  const fmt = spellTooltipFormat({ range: labels.range, units }, locale);

  const buildLabel = (bit: TalentSpecBit) => format(labels.build, { n: bit });

  return (
    <div className="space-y-3">
      {builds.length > 1 ? (
        <div role="group" aria-label={labels.builds} className="flex flex-wrap gap-1">
          {builds.map((b) => {
            const shown = b.spec === choice.spec;
            return (
              <button
                key={b.spec}
                type="button"
                aria-pressed={shown}
                onClick={() => setSelected(b.spec)}
                className={
                  shown
                    ? 'rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-amber-300'
                    : 'rounded border border-slate-800 px-3 py-1.5 text-sm text-slate-400 hover:text-amber-200'
                }
              >
                {buildLabel(b.spec)}
                {/* The word belongs to the build, not to the button pressing it,
                    and only the server knows which one it is. */}
                {b.spec === choice.active ? <Note>{labels.active}</Note> : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {specTree ? (
        <StatList items={[{ label: labels.spec, value: specTree.name }]} />
      ) : null}

      {build ? (
        <Panel title={`${buildLabel(build.spec)} · ${formatNumber(build.points, locale)} ${labels.points}`}>
          {build.points === 0 ? (
            // The server drops a build that spent no point anywhere, so an
            // empty build on the screen is one it unlocked and told us about —
            // the line states the fact the empty trees only show.
            <p className="pb-2 text-sm text-slate-400">{labels.open}</p>
          ) : null}
          <div className="flex flex-wrap gap-3 overflow-x-auto pb-1">
            {trees.map((tree) => (
              <TalentTree key={tree.treeId} tree={tree} build={build} fmt={fmt} labels={labels} locale={locale} />
            ))}
          </div>
          {missing.length > 0 ? (
            <p className="pt-2 text-sm text-slate-400">
              {labels.missing}{' '}
              {missing.map((row, index) => (
                <span key={row.talentId}>
                  {index > 0 ? ', ' : ''}
                  <span className="tabular-nums text-slate-300">{row.talentId}</span>
                  <span className="text-slate-500">
                    {' '}
                    ({format(labels.rankOf, { rank: row.rank, max: row.maxRank })})
                  </span>
                </span>
              ))}
            </p>
          ) : null}
        </Panel>
      ) : null}
    </div>
  );
}
