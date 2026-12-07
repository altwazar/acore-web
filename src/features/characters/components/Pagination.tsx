interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  labels: {
    prev: string;
    next: string;
    page: string; // 'Page {page} of {pages}'
    total: string; // '{total} found'
  };
  format: (template: string, vars: Record<string, string | number>) => string;
  onPage: (page: number) => void;
}

export function Pagination({ page, pages, total, labels, format, onPage }: PaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex items-center gap-3 pt-3 text-sm">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
        className="rounded border border-slate-700 bg-slate-900 px-3 py-1 text-slate-300 enabled:hover:bg-slate-800 disabled:opacity-40"
      >
        {labels.prev}
      </button>
      <span className="tabular-nums text-slate-400">{format(labels.page, { page, pages })}</span>
      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
        className="rounded border border-slate-700 bg-slate-900 px-3 py-1 text-slate-300 enabled:hover:bg-slate-800 disabled:opacity-40"
      >
        {labels.next}
      </button>
      <span className="ml-auto text-slate-500">{format(labels.total, { total })}</span>
    </nav>
  );
}
