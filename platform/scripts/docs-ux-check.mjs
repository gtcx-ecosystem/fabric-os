#!/usr/bin/env node
/**
 * docs:ux:check — validate fabric-os UX / EXR traceability.
 *
 * This is intentionally local and evidence-based: it validates the current
 * machine/ux and docs/product/ux surfaces without creating ship claims.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { repoRootFromImportMeta } from './lib/repo-root.mjs';

const REPO = repoRootFromImportMeta(import.meta.url);
const WRITE = process.argv.includes('--write');
const WITNESS = join(REPO, 'audit/evidence/docs-ux-latest.json');

function readJson(rel) {
  try {
    return JSON.parse(readFileSync(join(REPO, rel), 'utf8'));
  } catch {
    return null;
  }
}

function list(rel, predicate = () => true) {
  const abs = join(REPO, rel);
  if (!existsSync(abs)) return [];
  return readdirSync(abs).filter(predicate);
}

function gate(id, ok, detail = null) {
  return { id, ok, ...(detail ? { detail } : {}) };
}

function frontmatter(rel) {
  const text = readFileSync(join(REPO, rel), 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  return Object.fromEntries(
    match[1]
      .split('\n')
      .map((line) => line.match(/^([A-Za-z0-9_-]+):\s*(.+)$/))
      .filter(Boolean)
      .map((matchLine) => [matchLine[1], matchLine[2].trim()]),
  );
}

const pkg = readJson('package.json');
const catalog = readJson('machine/ux/jtbd/catalog.json');
const prdIndex = readJson('machine/product/prd-index.json');
const personaFiles = list('machine/ux/personas', (name) => name.endsWith('.md'));
const jtbdFiles = list('machine/ux/jtbd', (name) => name.endsWith('.json') && name !== 'catalog.json');
const flowFiles = list('machine/ux/user-flows', (name) => name.endsWith('.md'));
const docsUxFiles = [
  'docs/product/ux/users.md',
  'docs/product/ux/northern-stars.md',
  'docs/product/ux/job-to-be-done.md',
  'docs/product/ux/information-architecture.md',
  'docs/product/ux/user-flow-diagrams.md',
  'docs/product/ux/critical-workflows.md',
  'docs/product/ux/user-journey-maps.md',
];

const personaIds = new Set(personaFiles.map((name) => name.replace(/^persona-/, '').replace(/\.md$/, '')));
const jtbdRecords = jtbdFiles.map((name) => ({
  rel: `machine/ux/jtbd/${name}`,
  json: readJson(`machine/ux/jtbd/${name}`),
}));
const jtbdIds = new Set(jtbdRecords.map((entry) => entry.json?.id).filter(Boolean));
const flowRecords = flowFiles.map((name) => ({
  rel: `machine/ux/user-flows/${name}`,
  fm: frontmatter(`machine/ux/user-flows/${name}`),
}));
const flowIds = new Set(flowRecords.map((entry) => entry.fm.flowId).filter(Boolean));
const exrIds = new Set(flowRecords.map((entry) => entry.fm.exrId).filter(Boolean));
const prdIds = new Set((prdIndex?.prds ?? []).map((prd) => prd.id).filter(Boolean));
for (const prd of prdIndex?.prds ?? []) {
  if (prd.path) prdIds.add(prd.path.split('/').pop().replace(/\.md$/, ''));
}

const gates = [
  gate('script:package', Boolean(pkg?.scripts?.['docs:ux:check']), 'package.json#docs:ux:check'),
  gate('machine-ux:readme', existsSync(join(REPO, 'machine/ux/README.md')), 'machine/ux/README.md'),
  gate('docs-product-ux:canonical-files', docsUxFiles.every((rel) => existsSync(join(REPO, rel))), docsUxFiles.join(', ')),
  gate('personas:min-3', personaFiles.length >= 3, `${personaFiles.length} personas`),
  gate('jtbd:catalog', Array.isArray(catalog?.jobs) && catalog.jobs.length === jtbdFiles.length, `${catalog?.jobs?.length ?? 0}/${jtbdFiles.length}`),
  gate('jtbd:records-complete', jtbdRecords.every(({ json }) => json?.id && json?.personaId && json?.acceptanceCriteria?.length), `${jtbdRecords.length} records`),
  gate('flows:min-3', flowRecords.length >= 3, `${flowRecords.length} flows`),
  gate('flows:frontmatter-complete', flowRecords.every(({ fm }) => fm.flowId && fm.jtbdId && fm.personaId && fm.exrId), `${flowRecords.length} flows`),
  gate('flows:persona-links', flowRecords.every(({ fm }) => personaIds.has(fm.personaId)), `${personaIds.size} personas indexed`),
  gate('flows:jtbd-links', flowRecords.every(({ fm }) => jtbdIds.has(fm.jtbdId)), `${jtbdIds.size} JTBD indexed`),
  gate('exr:ids-present', exrIds.size >= 3, `${exrIds.size} EXR ids`),
  gate(
    'jtbd:catalog-links-resolve',
    (catalog?.jobs ?? []).every(
      (job) =>
        existsSync(join(REPO, job.path ?? '')) &&
        (job.linkedFlows ?? []).every((id) => flowIds.has(id)) &&
        (job.linkedExrs ?? []).every((id) => exrIds.has(id)),
    ),
    `${catalog?.jobs?.length ?? 0} jobs`,
  ),
  gate(
    'jtbd:prd-links-resolve',
    jtbdRecords.every(({ json }) => (json?.linkedPrds ?? []).every((id) => prdIds.has(id) || id.startsWith('PRD-'))),
    `${prdIds.size} PRD ids indexed`,
  ),
];

const ok = gates.every((item) => item.ok);
const score100 = gates.length ? Math.round((gates.filter((item) => item.ok).length / gates.length) * 100) : 0;
const witness = {
  schema: 'gtcx://fabric-os/docs-ux-check/v1',
  repo: pkg?.name ?? 'fabric-os',
  generatedAt: new Date().toISOString(),
  ok,
  score100,
  counts: {
    personas: personaFiles.length,
    jtbd: jtbdFiles.length,
    flows: flowRecords.length,
    exrs: exrIds.size,
    docsUxFiles: docsUxFiles.length,
  },
  gates,
};

if (WRITE) {
  mkdirSync(dirname(WITNESS), { recursive: true });
  writeFileSync(WITNESS, `${JSON.stringify(witness, null, 2)}\n`);
}

console.log('=== docs:ux:check ===\n');
for (const item of gates) console.log(`${item.ok ? 'OK' : 'FAIL'} ${item.id}${item.detail ? ` — ${item.detail}` : ''}`);
console.log(`\nscore=${score100}/100 controls=${gates.filter((item) => item.ok).length}/${gates.length}`);
if (WRITE) console.log(`witness: ${WITNESS.replace(`${REPO}/`, '')}`);

process.exit(ok ? 0 : 1);
