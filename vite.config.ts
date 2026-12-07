import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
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
      '/api': { target: 'http://127.0.0.1:8090', changeOrigin: true },
    },
  },
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'http://localhost:5173/' } },
    restoreMocks: true,
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
