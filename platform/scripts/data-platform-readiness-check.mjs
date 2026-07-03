#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { repoRootFromImportMeta } from './lib/repo-root.mjs';

const REPO = repoRootFromImportMeta(import.meta.url);
const WRITE = process.argv.includes('--write');
const WITNESS = join(REPO, 'audit/evidence/data-platform-readiness-latest.json');

function relExists(rel) {
  return existsSync(join(REPO, rel));
}

function text(rel) {
  return readFileSync(join(REPO, rel), 'utf8');
}

function gate(id, ok, detail) {
  return { id, ok, detail };
}

const migration = 'deploy/migrations/audit/002_data_platform_extensions_and_replay_timeseries.sql';
const seed = 'deploy/migrations/seeds/demo/001_fabric_external_demo_replay_events.sql';
const migrateScript = 'deploy/03-platform/scripts/migrate.sh';
const seedScript = 'deploy/03-platform/scripts/seed.sh';
const adr = 'docs/architecture/decisions/ADR-002-data-platform-postgres-pgvector-timeseries.md';
const runbook = 'docs/operations/deployment/data-platform-external-deploy-readiness.md';

const migrationSql = relExists(migration) ? text(migration) : '';
const seedSql = relExists(seed) ? text(seed) : '';
const migrateText = relExists(migrateScript) ? text(migrateScript) : '';
const seedText = relExists(seedScript) ? text(seedScript) : '';
const runbookText = relExists(runbook) ? text(runbook) : '';

const gates = [
  gate('adr:accepted', relExists(adr) && /status:\s*accepted/i.test(text(adr)), adr),
  gate('migration:present', relExists(migration), migration),
  gate(
    'migration:guarded-vector',
    /CREATE EXTENSION IF NOT EXISTS vector/i.test(migrationSql) &&
      /EXCEPTION WHEN OTHERS/i.test(migrationSql),
    migration
  ),
  gate(
    'migration:guarded-partman-cron',
    /pg_partman/i.test(migrationSql) &&
      /pg_cron/i.test(migrationSql) &&
      /RAISE NOTICE/i.test(migrationSql),
    migration
  ),
  gate(
    'migration:brin-replay',
    /USING BRIN \(created_at\)/i.test(migrationSql) &&
      /USING BRIN \(timestamp_ms\)/i.test(migrationSql),
    migration
  ),
  gate(
    'migration:no-vector-column-without-consumer',
    !/ADD COLUMN .*vector| vector\(/i.test(migrationSql),
    'no fabric-owned vector consumer found'
  ),
  gate(
    'migrate-script:current-dir',
    /REPO_ROOT.*deploy\/migrations|deploy\/migrations/.test(migrateText),
    migrateScript
  ),
  gate(
    'migrate-script:skips-seeds',
    /-path "\*\/seeds\/\*" -prune/.test(migrateText),
    migrateScript
  ),
  gate('seed:demo-present', relExists(seed), seed),
  gate(
    'seed:synthetic-and-idempotent',
    /Demo-grade synthetic/i.test(seedSql) && /ON CONFLICT \(event_id\) DO NOTHING/i.test(seedSql),
    seed
  ),
  gate(
    'seed-script:refuses-production',
    /REFUSING TO SEED PRODUCTION DATABASE/.test(seedText),
    seedScript
  ),
  gate(
    'deploy-runbook:honest-boundary',
    /AWS credentials/i.test(runbookText) && /Do not claim deployed/i.test(runbookText),
    runbook
  ),
  gate('deploy-runbook:hosting-target', /fabric\.gtcx\.africa/i.test(runbookText), runbook),
];

const okCount = gates.filter((item) => item.ok).length;
const score100 = Math.round((okCount / gates.length) * 100);
const witness = {
  schema: 'gtcx://fabric-os/data-platform-readiness/v1',
  repo: 'fabric-os',
  generatedAt: new Date().toISOString(),
  ok: gates.every((item) => item.ok),
  score100,
  dataPlatformDecision: adr,
  migration,
  seed,
  runbook,
  gates,
};

if (WRITE) {
  mkdirSync(dirname(WITNESS), { recursive: true });
  writeFileSync(WITNESS, `${JSON.stringify(witness, null, 2)}\n`);
}

console.log('=== data-platform:check ===\n');
for (const item of gates) console.log(`${item.ok ? 'OK' : 'FAIL'} ${item.id} - ${item.detail}`);
console.log(`\nscore=${score100}/100 controls=${okCount}/${gates.length}`);
if (WRITE) console.log(`witness: ${WITNESS.replace(`${REPO}/`, '')}`);
process.exit(witness.ok ? 0 : 1);
