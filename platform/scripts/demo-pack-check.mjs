#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { repoRootFromImportMeta } from './lib/repo-root.mjs';

const REPO = repoRootFromImportMeta(import.meta.url);
const WRITE = process.argv.includes('--write');
const WITNESS = join(REPO, 'audit/evidence/demo-pack-latest.json');

const INDEX = 'docs/operations/platform-services/external-demo-index.md';
const RUNBOOKS = [
  'docs/operations/runbooks/fabric-control-plane-demo-pack.md',
  'docs/operations/runbooks/fabric-compliance-gateway-demo-pack.md',
  'docs/operations/runbooks/fabric-replay-guard-demo-pack.md',
  'docs/operations/runbooks/fabric-ussd-handler-demo-pack.md',
];
const SEED = 'deploy/migrations/seeds/demo/001_fabric_external_demo_replay_events.sql';

function read(rel) {
  return readFileSync(join(REPO, rel), 'utf8');
}

function exists(rel) {
  return existsSync(join(REPO, rel));
}

function gate(id, ok, detail) {
  return { id, ok, detail };
}

function citedPaths(markdown) {
  const paths = [];
  const regex = /(?:Implementation path|Route source|Command source|Workflow source|JTBD source|PRD source|Seed path|Evidence source|Deploy source):\s+`([^`]+)`/gi;
  for (const match of markdown.matchAll(regex)) {
    paths.push(match[1].split('#')[0]);
  }
  return paths;
}

const gates = [];
gates.push(gate('index:present', exists(INDEX), INDEX));
if (exists(INDEX)) {
  const index = read(INDEX);
  gates.push(gate('index:matrix', /## Demo Matrix/i.test(index), INDEX));
  for (const runbook of RUNBOOKS) {
    gates.push(gate(`index:links:${runbook}`, index.includes(runbook.split('/').pop()), runbook));
  }
}

for (const runbook of RUNBOOKS) {
  const present = exists(runbook);
  gates.push(gate(`runbook:present:${runbook}`, present, runbook));
  if (!present) continue;
  const body = read(runbook);
  const demoCount = (body.match(/^## Demo \d+/gm) ?? []).length;
  gates.push(gate(`runbook:demo-count:${runbook}`, demoCount >= 3 && demoCount <= 4, `${demoCount} demos`));
  gates.push(gate(`runbook:wow:${runbook}`, (body.match(/WOW moment/g) ?? []).length >= demoCount, runbook));
  gates.push(gate(`runbook:seed:${runbook}`, (body.match(/Seed-data requirements/g) ?? []).length >= demoCount, runbook));
  gates.push(gate(`runbook:honest-prereq:${runbook}`, (body.match(/Honest prerequisites/g) ?? []).length >= demoCount, runbook));
  for (const rel of citedPaths(body)) {
    gates.push(gate(`cite:${runbook}:${rel}`, exists(rel), rel));
  }
}

gates.push(gate('seed:present', exists(SEED), SEED));
if (exists(SEED)) {
  const seed = read(SEED);
  gates.push(gate('seed:demo-grade', /Demo-grade synthetic/i.test(seed), SEED));
  gates.push(gate('seed:not-production-claim', !/production data/i.test(seed), SEED));
}

const okCount = gates.filter((item) => item.ok).length;
const score100 = Math.round((okCount / gates.length) * 100);
const witness = {
  schema: 'gtcx://fabric-os/demo-pack-check/v1',
  repo: 'fabric-os',
  generatedAt: new Date().toISOString(),
  ok: gates.every((item) => item.ok),
  score100,
  index: INDEX,
  runbooks: RUNBOOKS,
  seed: SEED,
  gates,
};

if (WRITE) {
  mkdirSync(dirname(WITNESS), { recursive: true });
  writeFileSync(WITNESS, `${JSON.stringify(witness, null, 2)}\n`);
}

console.log('=== demo:check ===\n');
for (const item of gates) console.log(`${item.ok ? 'OK' : 'FAIL'} ${item.id} - ${item.detail}`);
console.log(`\nscore=${score100}/100 controls=${okCount}/${gates.length}`);
if (WRITE) console.log(`witness: ${WITNESS.replace(`${REPO}/`, '')}`);
process.exit(witness.ok ? 0 : 1);
