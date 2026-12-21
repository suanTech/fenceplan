import uiStyling from './scripts/ui-styling.mjs';
import * as svelteParser from 'svelte-eslint-parser';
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
    files: ['**/*.html'],
    languageOptions: { parser: svelteParser },
    rules: { 'svelte/no-raw-special-elements': 'off' },
  },
  {
    files: ['**/*.{svelte,html,ts,js,mjs,cjs,mts,cts,tsx,jsx}'],
    // The lint implementation and fixture strings reference CSS. The offline report embeds its own styles.
    ignores: [
      'src/lib/ui/**',
      'scripts/style-boundary.test.mjs',
      'scripts/ui-styling.mjs',
      'scripts/report.mjs',
    ],
    plugins: { fenceplan: { rules: { 'ui-styling': uiStyling } } },
    rules: { 'fenceplan/ui-styling': 'error' },
  },
);
