import { QueryClientProvider } from '@tanstack/react-query';
import { RouterContextProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createTestQueryClient, parseSearch, stringifySearch } from '../app-providers';
import { routeTree } from '../routeTree.gen';
import { LocaleProvider } from '../shared/i18n';

interface RenderWithRouterOptions {
  // The address the components see themselves on: what a link marks active, and
  // what useParams would read. The UI under test is rendered inside the router,
  // not as one of its routes.
  path?: string;
}

// A component that contains a Link needs the router to build the href, and it
// needs the real route tree to know where the link points — the committed
// routeTree.gen.ts is the same one main.tsx mounts, and the search codecs of
// app-providers are the ones the browser sees, so an href asserted here is the
// href a user gets.
export function renderWithRouter(ui: ReactNode, { path = '/' }: RenderWithRouterOptions = {}) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    parseSearch,
    stringifySearch,
  });
  // What RouterProvider's Transitioner does: a raw history.push only reaches
  // the router when something routes it into router.load. Without this, a
  // component under test could navigate and the router state would sit still.
  router.history.subscribe((update) => void router.load(update));
  const utils = render(
    <LocaleProvider>
      <QueryClientProvider client={createTestQueryClient()}>
        <RouterContextProvider router={router}>{ui}</RouterContextProvider>
      </QueryClientProvider>
    </LocaleProvider>,
  );
  return { ...utils, router };
}
