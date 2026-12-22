import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export const stylesheet = /\.(?:css|pcss|postcss|scss|sass|less|styl|stylus)(?:[?#].*)?$/i;

const excluded = new Set([
  '.git',
  '.svelte-kit',
  'node_modules',
  'build',
  'artifacts',
  'test-results',
  'playwright-report',
  'src/lib/ui',
]);

// Walk untracked and hidden source files too. Only exclude exact generated paths.
export function misplacedStylesheets(cwd) {
  const violations = [];
  function visit(prefix) {
    for (const entry of readdirSync(join(cwd, prefix), { withFileTypes: true })) {
      const path = prefix + entry.name;
      if (excluded.has(path)) continue;
      if (entry.isDirectory()) visit(path + '/');
      else if (stylesheet.test(path)) violations.push(path);
    }
  }
  visit('');
  return violations;
}

if (import.meta.main) {
  for (const file of misplacedStylesheets(process.cwd())) {
    console.error(file + ': keep stylesheets inside src/lib/ui.');
    process.exitCode = 1;
  }
}
