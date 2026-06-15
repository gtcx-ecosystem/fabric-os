#!/usr/bin/env node
/**
 * session:handoff:reconcile — mark a hand-off acknowledged into the current workstream.
 *
 * Only reconciled hand-offs may be moved to sessions/archive/ by session:archive:write.
 *
 * Usage:
 *   node platform/scripts/ecosystem/session-handoff-reconcile.mjs --handoff <filename.md> [--write]
 *   pnpm session:handoff:reconcile -- --handoff handoff-secas-s2-01-...md --write
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const WRITE = process.argv.includes('--write');
const hIdx = process.argv.indexOf('--handoff');
const HANDOFF_ARG = hIdx >= 0 ? process.argv[hIdx + 1] : null;

const HANDOFF_DIR = join(ROOT, 'sessions/handoffs');
const CI_DIR = join(ROOT, 'sessions/ci');
const RECONCILE_PATH = join(CI_DIR, 'handoff-reconcile-latest.json');

function readJson(p) {
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function main() {
  if (!HANDOFF_ARG) {
    console.error('Usage: --handoff <handoff-filename.md> [--write]');
    process.exit(2);
  }

  const name = basename(HANDOFF_ARG);
  const handoffPath = join(HANDOFF_DIR, name);
  if (!existsSync(handoffPath)) {
    console.error(`Hand-off not found in sessions/handoffs/: ${name}`);
    process.exit(1);
  }

  const existing = readJson(RECONCILE_PATH) ?? {
    schema: 'gtcx://fabric-os/handoff-reconcile/v1',
    repo: 'fabric-os',
    reconciled: [],
  };

  const entry = {
    handoffPath: `sessions/handoffs/${name}`,
    reconciledAt: new Date().toISOString(),
    workstream: 'fabric-os',
  };

  const already = existing.reconciled.some((r) => basename(r.handoffPath ?? '') === name);
  if (!already) {
    existing.reconciled.push(entry);
  }
  existing.updatedAt = new Date().toISOString();

  if (WRITE) {
    mkdirSync(CI_DIR, { recursive: true });
    writeFileSync(RECONCILE_PATH, `${JSON.stringify(existing, null, 2)}\n`);
    console.log(`reconciled ${name}`);
    console.log(`witness ${RECONCILE_PATH}`);
    console.log('Hand-off stays in sessions/handoffs/. Use session:archive:write for transcript evidence.');
  } else {
    console.log(JSON.stringify({ wouldReconcile: entry, witness: existing }, null, 2));
    console.log('\nDry run. Use --write to persist.');
  }
}

main();
