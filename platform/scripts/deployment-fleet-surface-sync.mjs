#!/usr/bin/env node
/**
 * Fleet surface-sync audit.
 *
 * Reports, per repo in the deployment fleet matrix, whether that repo's
 * agent surfaces auto-load the deployment strategy — i.e. whether an agent
 * working in that repo can forget the infra/deployment doctrine.
 *
 * A repo "loads the strategy" when it carries the deployment-strategy agent
 * partial (.agent/deployment-strategy-pointer.md) or the doctrine tokens are
 * present in its CLAUDE.md / AGENTS.md.
 *
 * Report-only by default (like deployment-fleet-matrix). --strict exits
 * non-zero once the fleet rollout is expected to be complete.
 *
 * Flags: --write (persist witness), --json, --strict.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const FLEET_ROOT = join(ROOT, '..');
const SPEC_REL = 'machine/spec/deployment-fleet-matrix.json';
const OUT_REL = 'audit/evidence/deployment-fleet-surface-sync-latest.json';

const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');
const STRICT = process.argv.includes('--strict');
// No-regression floor: fail if coverage drops below --min <pct>. Ratchet up as
// repos are rolled out; never let coverage backslide. --strict = require 100%.
const minIdx = process.argv.indexOf('--min');
const MIN_PCT = minIdx !== -1 ? Number(process.argv[minIdx + 1]) : null;

const PARTIAL_REL = '.agent/deployment-strategy-pointer.md';
const SURFACES = ['.claude/CLAUDE.md', 'AGENTS.md'];
const MARKER = 'Infrastructure & Deployment Strategy (always-loaded)';

function read(abs) {
  return existsSync(abs) ? readFileSync(abs, 'utf8') : null;
}

function evaluateRepo(entry) {
  const repoRoot = join(FLEET_ROOT, entry.repo);
  const repoExists = existsSync(repoRoot);
  const hasPartial = existsSync(join(repoRoot, PARTIAL_REL));
  const loadedSurfaces = SURFACES.filter((s) => {
    const text = read(join(repoRoot, s));
    return text !== null && text.includes(MARKER);
  });
  const loadsStrategy = hasPartial || loadedSurfaces.length > 0;
  return {
    repo: entry.repo,
    role: entry.role,
    repoExists,
    hasPartial,
    loadedSurfaces,
    loadsStrategy,
  };
}

const spec = JSON.parse(readFileSync(join(ROOT, SPEC_REL), 'utf8'));
const repos = (spec.repos ?? []).map(evaluateRepo);
const present = repos.filter((r) => r.repoExists);
const loading = present.filter((r) => r.loadsStrategy);
const gaps = present.filter((r) => !r.loadsStrategy).map((r) => r.repo);
const coveragePct = present.length ? Math.round((loading.length / present.length) * 100) : 0;

const witness = {
  $schema: 'gtcx://fabric-os/deployment-fleet-surface-sync/v1',
  version: '1.0.0',
  updated: new Date().toISOString(),
  repo: 'fabric-os',
  coveragePct,
  reposLoadingStrategy: loading.length,
  reposPresent: present.length,
  gaps,
  repos,
  minPct: MIN_PCT,
  // Report-only by default. --strict requires 100%; --min <pct> is a
  // no-regression floor (fails only if coverage drops below it).
  ok: STRICT ? gaps.length === 0 : MIN_PCT !== null ? coveragePct >= MIN_PCT : true,
};

if (WRITE) {
  mkdirSync(dirname(join(ROOT, OUT_REL)), { recursive: true });
  writeFileSync(join(ROOT, OUT_REL), JSON.stringify(witness, null, 2) + '\n');
}

if (JSON_OUT) {
  console.log(JSON.stringify(witness, null, 2));
} else {
  console.log('=== Deployment fleet surface-sync ===\n');
  console.log(`strategy auto-load coverage: ${loading.length}/${present.length} repos (${coveragePct}%)\n`);
  for (const r of repos) {
    if (!r.repoExists) {
      console.log(`?  ${r.repo}: checkout absent`);
      continue;
    }
    const how = r.hasPartial ? 'partial' : r.loadedSurfaces.length ? r.loadedSurfaces.join(',') : '';
    console.log(`${r.loadsStrategy ? 'OK ' : 'GAP'} ${r.repo} (${r.role})${how ? ' — ' + how : ''}`);
  }
  if (gaps.length) console.log(`\nrollout needed: ${gaps.join(', ')}`);
  if (WRITE) console.log(`\nwitness: ${OUT_REL}`);
}

process.exit(witness.ok ? 0 : 1);
