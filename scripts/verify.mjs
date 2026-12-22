import { createServer, preview } from 'vite';
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { audit, writeReport } from './report.mjs';

const capture = !process.env.CI;
const issues = JSON.parse(fs.readFileSync('e2e/criteria.json', 'utf8'));
const event = process.env.GITHUB_EVENT_PATH
  ? JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
  : {};
if (process.env.CI && process.env.GITHUB_REPOSITORY) {
  const refs = [...(event.pull_request?.body ?? '').matchAll(/#(\d+)/g)].map((m) => m[1]);
  for (const n of new Set([...Object.keys(issues), ...refs])) {
    const body = execFileSync(
      'gh',
      ['api', 'repos/' + process.env.GITHUB_REPOSITORY + '/issues/' + n, '--jq', '.body'],
      { encoding: 'utf8' },
    );
    const live = Object.fromEntries(
      [...body.matchAll(/- \[.\] \*\*([A-Z]+-\d+)\*\* (.+)/g)].map((m) => [m[1], m[2].trim()]),
    );
    if (Object.keys(live).length || issues[n])
      assert.deepEqual(live, issues[n], 'Update criteria and tests for issue ' + n);
  }
}
const map = {};
for (const [issue, criteria] of Object.entries(issues))
  for (const id of Object.keys(criteria)) {
    assert(!map[id], 'Duplicate ' + id);
    map[id] = issue;
  }
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const run = sha + '/' + (process.env.GITHUB_RUN_ID || 'local') + '-' + randomUUID();
const latest = resolve('artifacts/latest');
fs.mkdirSync('artifacts', { recursive: true });
const root = fs.mkdtempSync(resolve('artifacts/.run-'));
const dev = await createServer({
  server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false },
});
await dev.listen();
const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true } });
const origin = server.resolvedUrls.local[0];
console.log('Isolated preview', origin);
async function suite(name, args, expected) {
  const dir = join(root, name);
  fs.mkdirSync(dir, { recursive: true });
  const env = {
    ...process.env,
    PROOF_MAP: JSON.stringify(expected),
    PROOF_DIR: dir,
    PROOF_RUN: run,
    PREVIEW_URL: origin,
    SHOWCASE_URL: dev.resolvedUrls.local[0],
  };
  delete env.GH_TOKEN;
  const child = spawn(
    process.execPath,
    [
      'node_modules/@playwright/test/cli.js',
      'test',
      ...args,
      capture ? '--reporter=./scripts/reporter.mjs' : '--reporter=list,./scripts/reporter.mjs',
      '--output=' + join(dir, 'raw'),
    ],
    { stdio: 'inherit', env },
  );
  const code = await new Promise((done) => child.on('exit', done));
  const data = JSON.parse(fs.readFileSync(join(dir, 'results.json'), 'utf8'));
  const review = audit(dir, expected, run, data.rows, capture);
  if (capture)
    writeReport(
      dir,
      review,
      run,
      name === 'probe' ? 'Negative control' : 'Fenceplan browser evidence',
    );
  else {
    const lines = [
      '## Browser checks',
      '',
      '| Journey | Browser | Result | Steps run |',
      '|---|---|---|---|',
    ];
    for (const row of review.rows) {
      const result = row.issues.length ? '❌ ' + row.issues.join(', ') : '✅ Passed';
      const steps = row.steps
        .map((step) => step.replace(row.id + ' · ', '').replaceAll('|', '&#124;'))
        .join('<br>');
      lines.push(`| ${row.id} | ${row.project} | ${result} | ${steps || 'None'} |`);
    }
    const summary = lines.join('\n') + '\n';
    console.log(summary);
    if (process.env.GITHUB_STEP_SUMMARY)
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  }
  if (name === 'probe') {
    assert.equal(code, 1);
    assert.equal(data.rows.length, 3);
    for (const r of data.rows)
      assert(
        r.status === 'failed' &&
          r.error.includes('KNOWN_BAD_COVERAGE') &&
          r.files.some((f) => f.filename.endsWith('.zip')) &&
          r.files.some((f) => f.filename.endsWith('.png')),
      );
  } else {
    console.log(name, review.rows.length, 'checks', review.problems);
    if (code !== 0 || review.problems.length || data.errors.length)
      throw Error(
        capture
          ? 'Incomplete browser evidence. Open ' + join(latest, name, 'index.html')
          : 'Browser checks failed',
      );
  }
  return data.rows;
}
try {
  const expected = Object.fromEntries(
    Object.entries(map).filter(([id]) => !['QA-1', 'QA-2'].includes(id)),
  );
  const app = await suite('app', ['--grep-invert', '^(.* )(QA-1|QA-2|PROBE-1) '], expected);
  if (capture) await verifyLocalEvidence(app, expected);
} finally {
  await dev.close();
  await server.close();
  if (capture) {
    const index = join(root, 'index.html');
    if (!fs.existsSync(index)) {
      const links = ['app', 'probe', 'report']
        .filter((name) => fs.existsSync(join(root, name, 'index.html')))
        .map((name) => `<p><a href="${name}/index.html">${name}</a></p>`);
      fs.writeFileSync(
        index,
        '<h1>Verification incomplete</h1>See the terminal for errors.' + links.join(''),
      );
    }
    fs.rmSync(latest, { recursive: true, force: true });
    fs.renameSync(root, latest);
    console.log('Browser report', join(latest, 'index.html'));
  } else {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

async function verifyLocalEvidence(app, expected) {
  const dir = join(root, 'app');
  function reject(label, criteria, token, rows) {
    assert(audit(dir, criteria, token, rows).problems.length, label);
    console.log('Rejected:', label);
  }
  reject('unimplemented criterion', { ...expected, 'NEW-1': 'new' }, run, app);
  reject('stale run', expected, run + 'stale', app);
  reject('skipped step', expected, run, [{ ...app[0], status: 'skipped' }, ...app.slice(1)]);
  const image = join(dir, app[0].files[0].filename);
  const bytes = fs.readFileSync(image);
  fs.unlinkSync(image);
  try {
    reject('deleted screenshot', expected, run, app);
  } finally {
    fs.writeFileSync(image, bytes);
  }
  await suite('probe', ['probe.spec.ts'], { 'PROBE-1': 'fixture' });
  const qa = await suite('report', ['report.spec.ts'], { 'QA-1': '3', 'QA-2': '3' });
  const combined = [...app, ...qa].map((r) => ({
    ...r,
    files: r.files.map((f) => ({
      ...f,
      filename: join(['QA-1', 'QA-2'].includes(r.id) ? 'report' : 'app', f.filename),
    })),
  }));
  const final = audit(root, map, run, combined);
  writeReport(root, final, run, 'Fenceplan acceptance report');
  assert.deepEqual(final.problems, []);
  const summary = [
    '',
    '| Issue | ID | Profile | Result | Captures |',
    '|---|---|---|---|---|',
    ...final.rows.map(
      (r) => '| #' + r.issue + ' | ' + r.id + ' | ' + r.project + ' | ✓ | ' + r.files.length + ' |',
    ),
  ];
  fs.writeFileSync(join(root, 'checklist.md'), summary.join('\n') + '\n');
  console.log('Verified', final.rows.length, 'browser criteria.');
}
