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
    files: ['src/**/*.html', 'static/**/*.html'],
    languageOptions: { parser: svelteParser },
    rules: { 'svelte/no-raw-special-elements': 'off' },
  },
  {
    files: ['{src,static}/**/*.{svelte,html,ts,js,mjs,cjs,mts,cts,tsx,jsx}'],
    ignores: ['src/lib/ui/**'],
    plugins: { fenceplan: { rules: { 'ui-styling': uiStyling } } },
    rules: { 'fenceplan/ui-styling': 'error' },
  },
);
