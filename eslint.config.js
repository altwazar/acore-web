import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'coverage',
      'test-results',
      'playwright-report',
      'src/routeTree.gen.ts',
      // The MPQ export the deployment drops in (see AGENTS.md): third-party
      // scripts and images, never our code, and not in the repository at all.
      'static',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      // projectService resolves the project from each file's tsconfig automatically.
      parserOptions: { projectService: true },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
);
