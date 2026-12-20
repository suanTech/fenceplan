import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { stripVTControlCharacters } from 'node:util';
const escape = (s) =>
  stripVTControlCharacters(String(s))
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const projects = { phone: [390, 844], desktop: [1360, 900], webkit: [390, 844] };

export function audit(dir, expected, run, results, capture = true) {
  const rows = [],
    problems = [];
  for (const id of Object.keys(expected)) {
    for (const [project, [width, height]] of Object.entries(projects)) {
      const found = results.filter((r) => r.id === id && r.project === project);
      const r = found[0] ?? { id, project, files: [], steps: [], status: 'missing' };
      const proofs = r.files.filter((f) => f.description);
      const issues = [];
      if (found.length !== 1 || r.status !== 'passed')
        issues.push('Expected one pass, got ' + r.status);
      if (!r.steps.length) issues.push('Missing assertion step');
      if (!capture && r.files.length) issues.push('Unexpected CI attachment');
      if (capture && proofs.length !== r.steps.length) issues.push('Missing screenshot or step');
      if (
        capture &&
        !proofs.some((f) => f.viewport.width === width && f.viewport.height === height)
      )
        issues.push('Required viewport missing');
      for (const f of r.files) {
        const file = path.join(dir, f.filename);
        if (!fs.existsSync(file)) {
          issues.push('Missing ' + f.filename);
          continue;
        }
        const data = fs.readFileSync(file);
        if (createHash('sha256').update(data).digest('hex') !== f.hash)
          issues.push('Digest mismatch');
        if (!f.description) continue;
        if (f.id !== id || f.run !== run || !r.steps.includes(id + ' · ' + f.description))
          issues.push('Stale or mismatched evidence');
        if (
          data.length < 100 ||
          data.toString('ascii', 1, 4) !== 'PNG' ||
          data.readUInt32BE(16) !== f.viewport.width ||
          data.readUInt32BE(20) !== f.viewport.height
        )
          issues.push('Invalid image dimensions');
      }
      if (issues.length) problems.push(id + ' ' + project + ' ' + issues.join(', '));
      rows.push({ ...r, issues });
    }
  }
  for (const r of results)
    if (!expected[r.id] || !projects[r.project])
      problems.push('Unmapped test ' + r.id + ' ' + r.project);
  return { rows, problems };
}

export function writeReport(dir, audit, run, title) {
  const { rows, problems } = audit;
  const html = rows
    .map((r) => {
      const evidence = r.files
        .map(
          (f) =>
            '<a href="' +
            escape(f.filename) +
            '">' +
            (f.description
              ? escape(f.route) + ' · ' + escape(f.description)
              : f.filename.endsWith('.zip')
                ? 'Failure trace'
                : 'Failure screenshot') +
            '</a>',
        )
        .join('');
      return (
        '<tr data-id="' +
        escape(r.id) +
        '" data-project="' +
        escape(r.project) +
        '"><td>' +
        escape(r.id) +
        '</td><td>' +
        escape(r.project) +
        '</td><td>' +
        (r.issues.length
          ? '☐ ' + escape(r.status === 'passed' ? 'incomplete' : r.status)
          : '✓ passed') +
        '</td><td>' +
        evidence +
        (r.error ? '<pre>' + escape(r.error) + '</pre>' : '') +
        '</td></tr>'
      );
    })
    .join('');
  const page =
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    title +
    '</title><style>body{font:15px system-ui;color:#193d32;max-width:1050px;margin:4% auto;padding:12px;overflow-wrap:anywhere}td{padding:10px;border-bottom:1px solid #ddd}a{display:block;color:#17614b;padding:6px}pre{white-space:pre-wrap;max-width:60vw;font-size:12px}@media(max-width:650px){tr{display:grid;grid-template-columns:repeat(3,1fr)}td:last-child{grid-column:1/-1}thead{display:none}}</style><h1>' +
    title +
    '</h1><small>' +
    escape(run) +
    '</small><p>' +
    escape(problems.join(' · ') || 'All criteria verified') +
    '</p><table><thead><tr><th>Criterion</th><th>Browser profile</th><th>Result</th><th>Route, assertion and evidence</th></tr></thead><tbody>' +
    html +
    '</tbody></table></html>';
  fs.writeFileSync(path.join(dir, 'index.html'), page);
  for (const [, href] of page.matchAll(/href="([^"]+)"/g))
    if (!fs.existsSync(path.join(dir, href))) throw Error('Broken report link ' + href);
}
