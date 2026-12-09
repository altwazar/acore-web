import { useState } from 'react';
import { formatNumber } from '../../../shared/format/numbers';
import type { Locale } from '../../../shared/i18n';
import type { TalentBuild, TalentTreeCatalog } from '../dto';
import {
  cellCenter,
  connectionLines,
  joinTree,
  nodeLeft,
  nodeTop,
  treeBackgroundUrl,
  treeEmblemUrl,
  treePoints,
  TREE_HEIGHT,
  TREE_WIDTH,
} from '../model';
import type { SubstitutionFormat } from '../expand';
import { TalentNode } from './TalentNode';

interface TalentTreeProps {
  tree: TalentTreeCatalog;
  // The build being looked at; the empty build of a two-build character still
  // gets its tree — with every node unlearned.
  build: TalentBuild | undefined;
  // Number/duration renderers for the tooltip substitution (model.spellTooltipFormat).
  fmt: SubstitutionFormat;
  labels: {
    points: string;
    rankOf: string;
    unlearned: string;
  };
  locale: Locale;
}

// One class tree: the client's backdrop from the static mount, the
// prerequisite lines over it, and every node of the reference on its cell —
// learned or not. The name and the emblem are data of the reference (enUS
// only on this server) and print as sent.
export function TalentTree({ tree, build, fmt, labels, locale }: TalentTreeProps) {
  const points = treePoints(build, tree.tab);
  const [emblemBroken, setEmblemBroken] = useState(false);
  const emblem = treeEmblemUrl(tree.image);

  return (
    <div role="group" aria-label={tree.name} className="shrink-0">
      <div className="mb-1 flex items-center gap-1.5">
        {!emblemBroken ? (
          <img
            src={emblem}
            alt=""
            width={23}
            height={23}
            decoding="async"
            onError={() => setEmblemBroken(true)}
            className="h-[23px] w-[23px] shrink-0 rounded-sm"
          />
        ) : (
          <span
            aria-hidden
            data-tree-emblem="missing"
            className="block h-[23px] w-[23px] shrink-0 rounded-sm border border-dashed border-slate-700 bg-slate-800/40"
          />
        )}
        <h3 className="text-sm font-semibold text-slate-200">
          {tree.name}{' '}
          <span className="font-normal text-amber-300 tabular-nums">
            ({formatNumber(points, locale)} {labels.points})
          </span>
        </h3>
      </div>
      <div
        data-tree={tree.tab}
        className="relative rounded-sm border border-slate-800"
        style={{
          width: TREE_WIDTH,
          height: TREE_HEIGHT,
          backgroundImage: `url(${treeBackgroundUrl(tree.image)})`,
        }}
      >
        {/* Prerequisite lines, drawn from the data rather than from the arrow
            sprites: a reference that points at a node this tree does not
            contain (the contract's known gaps) simply has no line. */}
        <svg
          aria-hidden
          width={TREE_WIDTH}
          height={TREE_HEIGHT}
          className="absolute inset-0"
          style={{ pointerEvents: 'none' }}
        >
          {connectionLines(tree).map((line, index) => {
            const from = cellCenter(line.from.row, line.from.col);
            const to = cellCenter(line.to.row, line.to.col);
            return (
              <line
                key={`${line.from.id}-${line.to.id}-${index}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="#475569"
                strokeWidth={2}
              />
            );
          })}
        </svg>
        {joinTree(tree, build).map((view) => (
          <TalentNode
            key={view.node.id}
            view={view}
            left={nodeLeft(view.node.col)}
            top={nodeTop(view.node.row)}
            spellData={tree.spellData}
            fmt={fmt}
            labels={{ rankOf: labels.rankOf, unlearned: labels.unlearned }}
          />
        ))}
      </div>
    </div>
  );
}
