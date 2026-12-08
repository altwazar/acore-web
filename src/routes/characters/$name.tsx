import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { requireSession } from '../../features/auth/guard';
import { CharacterPage } from '../../features/characters/components/CharacterPage';
import { characterCardSearchSchema, DEFAULT_TAB } from '../../features/characters/model';

// The card of one character, addressed by the name the list shows. The path
// segment is the name itself, so the URL is the whole state of the page; the only
// search param is the open tab.
export const Route = createFileRoute('/characters/$name')({
  validateSearch: (searchParams: Record<string, unknown>) =>
    characterCardSearchSchema.parse(searchParams),
  beforeLoad: ({ location }) => requireSession(location),
  component: CharacterRoute,
});

function CharacterRoute() {
  const { name } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate();
  return (
    <CharacterPage
      name={name}
      search={search}
      onTabChange={(tab) => {
        // The default tab is the absence of the param, so switching to Overview
        // cleans the URL instead of leaving ?tab=overview behind.
        void navigate({
          to: '/characters/$name',
          params: { name },
          search: { tab: tab === DEFAULT_TAB ? undefined : tab },
        });
      }}
    />
  );
}
