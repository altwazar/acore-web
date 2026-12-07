import { Link } from '@tanstack/react-router';
import type { CharacterListSearch } from '../model';

interface CharactersLinkProps {
  // A fragment of the list URL: the filter the value behind this link stands for.
  search: CharacterListSearch;
  children: string;
}

// A value of the card that is also a query: the guild, class, race or gender of a
// character links to the list filtered by it. Only the href meets the router here,
// so the component stays presentational.
export function CharactersLink({ search, children }: CharactersLinkProps) {
  return (
    <Link
      to="/characters"
      search={search}
      className="text-slate-200 underline decoration-slate-600 underline-offset-4 hover:text-amber-300"
    >
      {children}
    </Link>
  );
}
