#!/usr/bin/env node
/**
 * session:archive — move **reconciled** hand-offs from sessions/handoffs/ to archive/ (Protocol 49).
 *
 * Policy: unacknowledged hand-offs stay in handoffs/ until listed in
 * sessions/ci/handoff-reconcile-latest.json (via session:handoff:reconcile).
 *
 * Usage:
 *   node platform/scripts/ecosystem/session-archive.mjs [--write] [--date YYYY-MM-DD]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const WRITE = process.argv.includes('--write');
const dateIdx = process.argv.indexOf('--date');
const ARCHIVE_DATE = dateIdx >= 0 ? process.argv[dateIdx + 1] : new Date().toISOString().slice(0, 10);

const HANDOFF_DIR = join(ROOT, 'sessions/handoffs');
const ARCHIVE_DIR = join(ROOT, 'sessions/archive', ARCHIVE_DATE);
const CI_DIR = join(ROOT, 'sessions/ci');
const WITNESS_PATH = join(CI_DIR, 'session-archive-latest.json');
const RECONCILE_PATH = join(CI_DIR, 'handoff-reconcile-latest.json');

function readJson(p) {
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function reconciledBasenames() {
  const reconcile = readJson(RECONCILE_PATH);
  const items = reconcile?.reconciled ?? [];
  return new Set(
    items.map((item) => {
      const path = item.handoffPath ?? item.path ?? item;
      return typeof path === 'string' ? basename(path) : null;
    }).filter(Boolean),
  );
}

function main() {
  const moved = [];
  const skipped = [];

  if (!existsSync(HANDOFF_DIR)) {
    console.error('No sessions/handoffs/ directory');
    process.exit(1);
  }

  const reconciled = reconciledBasenames();
  if (reconciled.size === 0) {
    const payload = {
      schema: 'gtcx://fabric-os/session-archive/v1',
      at: new Date().toISOString(),
      repo: 'fabric-os',
      archiveDate: ARCHIVE_DATE,
      policy: 'archive-only-reconciled-handoffs',
      moved: [],
      skippedReason: 'no reconciled handoffs in sessions/ci/handoff-reconcile-latest.json',
    };
    if (WRITE) {
      mkdirSync(CI_DIR, { recursive: true });
      writeFileSync(WITNESS_PATH, `${JSON.stringify(payload, null, 2)}\n`);
    }
    console.log(JSON.stringify(payload, null, 2));
    console.log('\nNo reconciled handoffs to archive. Run session:handoff:reconcile first.');
    return;
  }

  for (const name of readdirSync(HANDOFF_DIR)) {
    if (!name.endsWith('.md') || name === 'README.md') continue;
    if (!reconciled.has(name)) {
      skipped.push({ file: name, reason: 'not reconciled — remains in handoffs/' });
      continue;
    }
    const src = join(HANDOFF_DIR, name);
    const dest = join(ARCHIVE_DIR, name);
    if (WRITE) {
      mkdirSync(ARCHIVE_DIR, { recursive: true });
      renameSync(src, dest);
    }
    moved.push({ from: `sessions/handoffs/${name}`, to: `sessions/archive/${ARCHIVE_DATE}/${name}` });
  }

  const payload = {
    schema: 'gtcx://fabric-os/session-archive/v1',
    at: new Date().toISOString(),
    repo: 'fabric-os',
    archiveDate: ARCHIVE_DATE,
    policy: 'archive-only-reconciled-handoffs',
    reconcileWitness: 'sessions/ci/handoff-reconcile-latest.json',
    moved,
    skipped,
  };

  if (WRITE) {
    mkdirSync(CI_DIR, { recursive: true });
    writeFileSync(WITNESS_PATH, `${JSON.stringify(payload, null, 2)}\n`);
    console.log(`archived ${moved.length} reconciled handoff(s) → sessions/archive/${ARCHIVE_DATE}/`);
    console.log(`skipped ${skipped.length} unacknowledged handoff(s) in handoffs/`);
    console.log(`witness ${WITNESS_PATH}`);
  } else {
    console.log(JSON.stringify(payload, null, 2));
    console.log('\nDry run. Use --write to persist.');
  }
}

main();
