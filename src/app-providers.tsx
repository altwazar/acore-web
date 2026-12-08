import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createRouter, parseSearchWith, stringifySearchWith } from '@tanstack/react-router';
import { expireSession } from './features/auth/use-auth';
import { routeTree } from './routeTree.gen';
import { ApiError } from './shared/api/problem';
import { LocaleProvider } from './shared/i18n';

// Plain, human-shareable query strings (?sort=level&race=4) instead of the
// router's default JSON quoting (?isBot=%22true%22): everything is passed as a
// bare string and the route's zod schema coerces and validates it.
export const parseSearch = parseSearchWith((value) => value);
export const stringifySearch = stringifySearchWith((value) =>
  typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    ? String(value)
    : JSON.stringify(value),
);

// Router and QueryClient live here (not in main.tsx) so tests can render the
// real app with a fresh QueryClient per case.
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
    // Deterministic tests: no focus-refetch timers.
  });
}

const router = createRouter({ routeTree, parseSearch, stringifySearch });

const queryClient = new QueryClient({
  // A 401 from any data route means the session died: the token passed its
  // expiry (the server has no revocation, so the guard cannot see it coming)
  // or the account is gone. Forget it and send the user back to the login,
  // keeping the address. The login route's own 401s are mutations and never
  // reach this handler.
  queryCache: new QueryCache({
    onError: (error) => {
      if (!(error instanceof ApiError) || error.status !== 401) return;
      expireSession();
      const location = router.state.location;
      if (location.pathname === '/login') return;
      const next = `${location.pathname}${location.searchStr}`;
      void router.navigate({ to: '/login', search: { next: next.length > 0 ? next : undefined } });
    },
  }),
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export function AppProviders() {
  return (
    <LocaleProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </LocaleProvider>
  );
}
