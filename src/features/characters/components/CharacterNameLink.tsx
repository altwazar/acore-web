import { Link } from '@tanstack/react-router';

interface CharacterNameLinkProps {
  // The spelling of the server, which is also the path segment of the card: the
  // lookup ignores case, so a link built from this name opens this character.
  name: string;
}

// The name column is the way into the card. Only the href meets the router here.
export function CharacterNameLink({ name }: CharacterNameLinkProps) {
  return (
    <Link
      to="/characters/$name"
      params={{ name }}
      className="font-medium text-slate-100 underline decoration-slate-600 underline-offset-4 hover:text-amber-300"
    >
      {name}
    </Link>
  );
}
