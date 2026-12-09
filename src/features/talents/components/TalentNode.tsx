import { useId, useState } from 'react';
import { format } from '../../../shared/i18n';
import { expandDescription, type SubstitutionFormat } from '../expand';
import { spellIconUrl, tooltipRank, NODE_ICON, type TalentNodeView } from '../model';
import type { SpellDataMap } from '../dto';

interface TalentNodeProps {
  view: TalentNodeView;
  // Pixel position inside the tree backdrop, from model.nodeLeft/nodeTop.
  left: number;
  top: number;
  // The reference's raw effect columns, shared by the whole tree: they let the
  // tooltip substitute $s1%/$d/… codes. See expand.ts.
  spellData: SpellDataMap;
  fmt: SubstitutionFormat;
  labels: {
    rankOf: string;
    unlearned: string;
  };
}

// One talent of the grid: the spell icon, the learned rank in its corner, and
// the description of that rank (rank 1 for a node nothing was spent on — the
// rank the next point would take) shown on hover and on keyboard focus. The
// description is the contract's tooltip template with the substitution codes
// ($s1%) unresolved: the numbers are not in the database, and the page prints
// the text as it came rather than inventing values for it.
export function TalentNode({ view, left, top, spellData, fmt, labels }: TalentNodeProps) {
  const { node, learned } = view;
  const rank = tooltipRank(node, learned);
  // The icon the API named; the button itself is the accessible object, so a
  // node without an icon name and a missing file both leave the same dashed
  // frame — the tile keeps every word the reference sent (as with the gear).
  const src = node.icon === undefined ? undefined : spellIconUrl(node.icon);
  const [icon, setIcon] = useState({ src, broken: false });
  if (src !== icon.src) setIcon({ src, broken: false });
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const tipId = useId();

  const rankText =
    learned === undefined ? labels.unlearned : format(labels.rankOf, { rank: learned.rank, max: node.maxRank });

  const show = (target: HTMLElement) => {
    const box = target.getBoundingClientRect();
    setTip({ x: box.left + box.width / 2, y: box.bottom + 6 });
  };

  // The description is a template; it is only substituted while the tooltip
  // is actually shown, and codes the data cannot answer ($AP, $<mult>, $G…;)
  // stay in the text as the reference sent them (expand.ts).
  const tipText =
    tip !== null && rank?.description !== undefined
      ? expandDescription(rank.spellId, rank.description, spellData, fmt)
      : undefined;

  return (
    <button
      type="button"
      data-talent={node.id}
      aria-label={`${node.name} — ${rankText}`}
      aria-describedby={tip ? tipId : undefined}
      onMouseEnter={(event) => show(event.currentTarget)}
      onMouseLeave={() => setTip(null)}
      onFocus={(event) => show(event.currentTarget)}
      onBlur={() => setTip(null)}
      className="absolute cursor-pointer p-0"
      style={{ left, top, width: NODE_ICON, height: NODE_ICON }}
    >
      {src && !icon.broken ? (
        <img
          src={src}
          alt=""
          width={NODE_ICON}
          height={NODE_ICON}
          loading="lazy"
          decoding="async"
          onError={() => setIcon({ src, broken: true })}
          className="h-9 w-9 rounded-sm border border-slate-600 object-cover"
          style={learned ? { borderColor: '#d97706' } : { opacity: 0.45, filter: 'grayscale(0.85)' }}
        />
      ) : (
        <span
          aria-hidden
          data-talent-icon="missing"
          className="block h-9 w-9 rounded-sm border border-dashed border-slate-600 bg-slate-800/40"
        />
      )}
      {learned ? (
        <span className="absolute bottom-0 right-0 rounded-sm bg-black/80 px-0.5 text-[9px] leading-3 text-amber-300 tabular-nums">
          {learned.rank}/{node.maxRank}
        </span>
      ) : null}
      {tip ? (
        <span
          id={tipId}
          role="tooltip"
          className="pointer-events-none fixed z-50 w-64 -translate-x-1/2 rounded border border-slate-700 bg-slate-950/95 p-2 text-left text-xs leading-snug shadow-xl"
          style={{ left: tip.x, top: tip.y }}
        >
          <span className="block font-semibold text-amber-300">{node.name}</span>
          <span className="block text-slate-400">{rankText}</span>
          {tipText !== undefined ? (
            <span className="mt-1 block whitespace-pre-line text-slate-300">{tipText}</span>
          ) : null}
        </span>
      ) : null}
    </button>
  );
}
