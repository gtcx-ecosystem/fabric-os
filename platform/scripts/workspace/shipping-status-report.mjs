#!/usr/bin/env node
/**
 * Per-repo shipping status report — plain-language roadmap position.
 * @see bridge-os/pm/spec/shipping-culture-pm-engine.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { emitShippingStatusReport } from '../../../../bridge-os/platform/scripts/lib/build-shipping-status-report.mjs';

function resolveComposite100(repoRoot) {
  const tracks = join(repoRoot, 'pm/shipping-tracks.json');
  if (existsSync(tracks)) {
    const doc = JSON.parse(readFileSync(tracks, 'utf8'));
    if (typeof doc.composite100 === 'number') return doc.composite100;
    if (typeof doc.bottomLine?.auditComposite100 === 'number') return doc.bottomLine.auditComposite100;
  }
  const composite = join(repoRoot, 'audit/evidence/composite-audit-latest.json');
  if (existsSync(composite)) {
    const data = JSON.parse(readFileSync(composite, 'utf8'));
    if (typeof data.composite100 === 'number') return data.composite100;
  }
  return null;
}

const args = process.argv.slice(2);
const write = args.includes('--write') || args.includes('-w');
const brief = args.includes('--brief');
const json = args.includes('--json');

const repoRoot = process.cwd();
const report = emitShippingStatusReport(repoRoot, { write: false, brief });
const composite100 = resolveComposite100(repoRoot);
if (composite100 != null) {
  report.composite100 = composite100;
  report.markdown = report.markdown.replace(
    /Composite audit score: \*\*[^*]+\*\*\./,
    `Composite audit score: **${composite100}/100**.`,
  );
}

if (write) {
  const ciDir = join(repoRoot, 'pm/ci');
  if (!existsSync(ciDir)) mkdirSync(ciDir, { recursive: true });
  writeFileSync(join(ciDir, 'shipping-status-latest.json'), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(join(ciDir, 'shipping-status-latest.md'), `${report.markdown}\n`);
}

if (json) {
  const { markdown: _md, ...out } = report;
  console.log(JSON.stringify(out, null, 2));
} else {
  console.log(report.markdown);
}
