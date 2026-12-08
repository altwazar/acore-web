import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { requireSession } from '../../features/auth/guard';
import { CharactersPage } from '../../features/characters/components/CharactersPage';
import { characterListSearchSchema } from '../../features/characters/model';

// The character list. Search params are validated by the same zod schema the
// model uses, so URL state is typed end-to-end; the page component receives it
// as a plain prop and stays free of router imports. A plain function (rather
// than the schema object) keeps the navigation input type permissive: links
// may omit search params and validateSearch fills the defaults.
export const Route = createFileRoute('/characters/')({
  validateSearch: (searchParams: Record<string, unknown>) =>
    characterListSearchSchema.parse(searchParams),
  // Without a live session the list does not exist: the guard bounces to the
  // login page with this address in ?next=.
  beforeLoad: ({ location }) => requireSession(location),
  component: CharactersRoute,
});

// A named component so Route.useSearch() passes the rules-of-hooks lint.
// The router meets the page here: search params in, navigation out.
function CharactersRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  return (
    <CharactersPage
      search={search}
      onSearchChange={(next) => {
        void navigate({ to: '/characters', search: next });
      }}
    />
  );
}
