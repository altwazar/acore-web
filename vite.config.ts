import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// API_PROXY_TARGET from .env points the dev proxy at the running acore-api;
// it is read by vite in node only and never reaches the browser bundle.
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    // The client assets (images/wow/icons/... the card's item icons are read from)
    // live in ./static: unpacked from the game's MPQs by whoever deploys this, and
    // gitignored — the repository carries no copy of them. In dev and preview vite
    // serves that directory from the site root, which is how nginx and the
    // container serve it in production (see deploy/nginx.conf). A build never
    // copies it into dist/: the bundle stays small and the files are mounted, not
    // shipped. Without the directory the icons simply 404 and the card draws blank
    // frames instead of breaking.
    publicDir: command === 'build' ? false : 'static',
    plugins: [
      tailwindcss(),
      // File-based routes: regenerates src/routeTree.gen.ts (committed artifact).
      tanstackRouter({ target: 'react', autoCodeSplitting: false }),
      react(),
    ],
    server: {
      host: '127.0.0.1',
      port: 5173,
      proxy: {
        // acore-api listens on 127.0.0.1:8090 locally (../acore-api/.env API_PORT);
        // the frontend always calls relative /api/v1/..., so there is no CORS.
        '/api': { target: env.API_PROXY_TARGET || 'http://127.0.0.1:8090', changeOrigin: true },
      },
    },
    test: {
      environment: 'jsdom',
      environmentOptions: { jsdom: { url: 'http://localhost:5173/' } },
      restoreMocks: true,
      setupFiles: ['src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      // Coverage is a diagnostic, not a gate: `make test-coverage` prints where the
      // tests do not reach (the rare branches of talents/expand.ts, the fallbacks of
      // icons.ts), CI uploads the report and nothing turns red over a number. No
      // thresholds on purpose: a figure to hit buys tests that assert nothing long
      // before it finds a bug. Playwright is not counted here - the E2E specs drive
      // chromium over HTTP, outside the process vitest instruments.
      coverage: {
        provider: 'v8',
        reportOnFailure: true,
        reporter: ['text', 'html', 'cobertura'],
        include: ['src/**'],
        exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/routeTree.gen.ts'],
      },
    },
  };
});
