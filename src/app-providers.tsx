import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createRouter, parseSearchWith, stringifySearchWith } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';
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

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

const router = createRouter({ routeTree, parseSearch, stringifySearch });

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
