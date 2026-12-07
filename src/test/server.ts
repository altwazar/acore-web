// MSW server shared by all Vitest tests (lifecycle in src/test/setup.ts).
// Handlers are relative to the jsdom location http://localhost:5173/, the same
// origin the dev server uses, so code can call the API with relative /api paths.
import { setupServer } from 'msw/node';

export const server = setupServer();
