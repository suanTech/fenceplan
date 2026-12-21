import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export default class EvidenceReporter {
  rows = [];
  errors = [];
  onError(error) {
    this.errors.push(error.message);
  }
  onTestEnd(test, result) {
    const id = test.title.split(' ')[0];
    const project = test.parent.project().name;
    const folder = process.env.PROOF_DIR;
    const issue = JSON.parse(process.env.PROOF_MAP)[id] ?? 'unmapped';
    const prefix = path.join(String(issue), id.replace(/[^A-Z0-9-]/g, '_'), project);
    const files = [];
    for (const attachment of result.attachments) {
      const isStep = attachment.name.startsWith('proof-');
      if (!isStep && !['screenshot', 'trace'].includes(attachment.name)) continue;
      const bytes = attachment.body ?? fs.readFileSync(attachment.path);
      const meta = result.annotations.find((a) => a.type === attachment.name);
      const filename = path.join(
        prefix,
        files.length + 1 + (attachment.name === 'trace' ? '.zip' : '.png'),
      );
      fs.mkdirSync(path.join(folder, prefix), { recursive: true });
      fs.writeFileSync(path.join(folder, filename), bytes);
      files.push({
        filename,
        hash: createHash('sha256').update(bytes).digest('hex'),
        ...(isStep && meta ? JSON.parse(meta.description) : {}),
      });
    }
    const error = result.errors.map((e) => e.message).join('\n');
    if (error)
      console.log(
        id === 'PROBE-1' && error.includes('KNOWN_BAD_COVERAGE')
          ? 'Expected negative control recorded for ' + project
          : error,
      );
    this.rows.push({
      id,
      issue,
      project,
      status: result.status,
      error,
      files,
      steps: result.steps.filter((s) => s.category === 'test.step').map((s) => s.title),
    });
  }
  onEnd(result) {
    fs.writeFileSync(
      path.join(process.env.PROOF_DIR, 'results.json'),
      JSON.stringify({ status: result.status, rows: this.rows, errors: this.errors }, null, 2),
    );
  }
}
