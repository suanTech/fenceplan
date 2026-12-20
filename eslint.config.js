import js from '@eslint/js';
import ts from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import { defineConfig } from 'eslint/config';
export default defineConfig(
  {
    ignores: [
      '.svelte-kit/**',
      'artifacts/**',
      'build/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  { languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  { files: ['**/*.svelte'], languageOptions: { parserOptions: { parser: ts.parser } } },
  {
    files: ['src/**/*.{svelte,ts,js}'],
    ignores: ['src/lib/ui/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...[
          'SvelteStyleElement',
          'SvelteAttribute[key.name="class"]',
          'SvelteAttribute[key.name="style"]',
          'SvelteDirective[kind="Class"]',
          'SvelteDirective[kind="Style"]',
          'ImportDeclaration[source.value=/\\.css$/]',
        ].map((selector) => ({ selector, message: 'Keep styling inside src/lib/ui.' })),
      ],
    },
  },
);
