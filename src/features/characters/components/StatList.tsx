import type { ReactNode } from 'react';

export interface StatItem {
  label: string;
  value: ReactNode;
}

interface StatListProps {
  title?: string;
  items: StatItem[];
}

// Label/value pairs of the card. A definition list because every value belongs
// to its label, and the labels are the few words the API does not answer for us.
export function StatList({ title, items }: StatListProps) {
  return (
    <section className="rounded border border-slate-800 bg-slate-900/60 p-3">
      {title ? (
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </h2>
      ) : null}
      <dl className="grid gap-x-6 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="flex items-baseline justify-between gap-3 py-0.5">
            <dt className="text-xs uppercase tracking-wide text-slate-500">{item.label}</dt>
            <dd className="text-right tabular-nums text-slate-100">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// The dash of an absent value, as in the list. Decorative for a reader: the cell
// says nothing, so it is hidden from the accessible name.
export function Empty() {
  return <span aria-hidden className="text-slate-500">—</span>;
}

// A code whose dictionary name the API did not send (bracket, skill, tree): the
// number the database holds is the only thing we can honestly show, so it goes on
// the screen instead of a word invented on the frontend.
export function Code({ value }: { value: number }) {
  return <span className="tabular-nums text-slate-400">{value}</span>;
}

// A titled block of the card: the heading is our text, the table inside is data.
export function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded border border-slate-800 bg-slate-900/60 p-3">
      <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h2>
      {children}
    </section>
  );
}

// Column headings of the card's tables, shared by the three tables so their
// header row looks the same everywhere.
export function TableHead({ columns }: { columns: Array<{ label: string; numeric?: boolean }> }) {
  return (
    <thead>
      <tr className="border-b border-slate-700 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
        {columns.map((column) => (
          <th
            key={column.label}
            scope="col"
            className={`py-2 pr-3 last:pr-0 ${column.numeric ? 'text-right' : ''}`}
          >
            {column.label}
          </th>
        ))}
      </tr>
    </thead>
  );
}

// The small word next to a value that qualifies it (bot, captain, leader).
export function Note({ children }: { children: ReactNode }) {
  return (
    <span className="ml-2 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-400">
      {children}
    </span>
  );
}
