#!/usr/bin/env node
/**
 * session:archive — move superseded hand-offs to sessions/archive/ (Protocol 49).
 *
 * Usage:
 *   node platform/scripts/ecosystem/session-archive.mjs [--write] [--date YYYY-MM-DD]
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const WRITE = process.argv.includes('--write');
const dateIdx = process.argv.indexOf('--date');
const ARCHIVE_DATE = dateIdx >= 0 ? process.argv[dateIdx + 1] : new Date().toISOString().slice(0, 10);

const HANDOFF_DIR = join(ROOT, 'sessions/handoffs');
const ARCHIVE_DIR = join(ROOT, 'sessions/archive', ARCHIVE_DATE);
const CI_DIR = join(ROOT, 'sessions/ci');
const WITNESS_PATH = join(CI_DIR, 'session-archive-latest.json');

function main() {
  const moved = [];
  if (!existsSync(HANDOFF_DIR)) {
    console.error('No sessions/handoffs/ directory');
    process.exit(1);
  }

  const witness = readJson(join(CI_DIR, 'session-handoff-latest.json'));
  const keep = witness?.handoffPath ? basename(witness.handoffPath) : null;

  for (const name of readdirSync(HANDOFF_DIR)) {
    if (!name.endsWith('.md') || name === 'README.md') continue;
    if (keep && name === keep) continue;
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
    keptHandoff: keep,
    moved,
  };

  if (WRITE) {
    mkdirSync(CI_DIR, { recursive: true });
    writeFileSync(WITNESS_PATH, `${JSON.stringify(payload, null, 2)}\n`);
    console.log(`archived ${moved.length} handoff(s) → sessions/archive/${ARCHIVE_DATE}/`);
    console.log(`witness ${WITNESS_PATH}`);
  } else {
    console.log(JSON.stringify(payload, null, 2));
    console.log('\nDry run. Use --write to persist.');
  }
}

function readJson(p) {
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

main();
