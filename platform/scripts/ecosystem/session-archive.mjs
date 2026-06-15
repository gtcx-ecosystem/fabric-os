#!/usr/bin/env node
/**
 * session:archive — cold-store session **evidence** (NOT hand-offs).
 *
 * Archive = transcripts, open-items snapshots, forensic witnesses.
 * Hand-offs stay in sessions/handoffs/ — reconcile marks workstream intake, not archive.
 *
 * Usage:
 *   node platform/scripts/ecosystem/session-archive.mjs [--write] [--date YYYY-MM-DD]
 *   node platform/scripts/ecosystem/session-archive.mjs --write --session-id fabric-6-15-kimi
 *   node platform/scripts/ecosystem/session-archive.mjs --write --transcript path/to/export.txt
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const WRITE = process.argv.includes('--write');
const dateIdx = process.argv.indexOf('--date');
const ARCHIVE_DATE = dateIdx >= 0 ? process.argv[dateIdx + 1] : new Date().toISOString().slice(0, 10);
const sidIdx = process.argv.indexOf('--session-id');
const SESSION_ID = sidIdx >= 0 ? process.argv[sidIdx + 1] : null;
const txIdx = process.argv.indexOf('--transcript');
const TRANSCRIPT_ARG = txIdx >= 0 ? resolve(process.argv[txIdx + 1]) : null;

const TRANSCRIPTS_DIR = join(ROOT, 'sessions/transcripts');
const ARCHIVE_ROOT = join(ROOT, 'sessions/archive', ARCHIVE_DATE);
const CI_DIR = join(ROOT, 'sessions/ci');
const WITNESS_PATH = join(CI_DIR, 'session-archive-latest.json');

function readJson(p) {
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function copyIfExists(src, dest) {
  if (!existsSync(src)) return null;
  if (WRITE) {
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(src, dest);
  }
  return dest;
}

function archiveSession(sessionId, transcriptOverride) {
  const indexPath = join(TRANSCRIPTS_DIR, `${sessionId}.json`);
  const index = readJson(indexPath);
  const transcriptPath = transcriptOverride ?? index?.transcriptPath ?? index?.operatorSource;
  const archived = { sessionId, artifacts: [] };

  if (transcriptPath && existsSync(transcriptPath)) {
    const name = basename(transcriptPath);
    const dest = join(ARCHIVE_ROOT, 'transcripts', `${sessionId}-${name}`);
    const rel = copyIfExists(transcriptPath, dest);
    if (rel) archived.artifacts.push({ kind: 'transcript', to: `sessions/archive/${ARCHIVE_DATE}/transcripts/${sessionId}-${name}` });
  }

  const openItems = join(ROOT, 'pm/ci', `session-open-items-${sessionId}.json`);
  const oiDest = join(ARCHIVE_ROOT, 'ci', `session-open-items-${sessionId}.json`);
  const oiRel = copyIfExists(openItems, oiDest);
  if (oiRel) archived.artifacts.push({ kind: 'open-items', to: `sessions/archive/${ARCHIVE_DATE}/ci/session-open-items-${sessionId}.json` });

  if (index) {
    const idxDest = join(ARCHIVE_ROOT, 'transcripts', `${sessionId}-index.json`);
    if (WRITE) {
      mkdirSync(dirname(idxDest), { recursive: true });
      writeFileSync(
        idxDest,
        `${JSON.stringify({ ...index, archivedAt: new Date().toISOString(), archiveDate: ARCHIVE_DATE }, null, 2)}\n`,
      );
    }
    archived.artifacts.push({ kind: 'transcript-index', to: `sessions/archive/${ARCHIVE_DATE}/transcripts/${sessionId}-index.json` });
  }

  const handoffPath = index?.handoffPath;
  if (handoffPath) {
    archived.handoffRef = handoffPath;
    archived.note = 'Hand-off remains in sessions/handoffs/ — not moved by archive';
  }

  return archived;
}

function main() {
  const sessions = [];
  if (SESSION_ID) {
    sessions.push(archiveSession(SESSION_ID, TRANSCRIPT_ARG));
  } else if (TRANSCRIPT_ARG) {
    const id = basename(TRANSCRIPT_ARG).replace(/\.[^.]+$/, '');
    sessions.push(archiveSession(id, TRANSCRIPT_ARG));
  } else if (existsSync(TRANSCRIPTS_DIR)) {
    for (const f of readdirSync(TRANSCRIPTS_DIR)) {
      if (!f.endsWith('.json') || f === 'README.md') continue;
      const id = f.replace(/\.json$/, '');
      if (id.startsWith('fabric-') || id.length >= 8) sessions.push(archiveSession(id));
    }
  }

  const payload = {
    schema: 'gtcx://fabric-os/session-archive/v1',
    at: new Date().toISOString(),
    repo: 'fabric-os',
    archiveDate: ARCHIVE_DATE,
    policy: 'archive-transcripts-and-ci-evidence-not-handoffs',
    handoffsRemainIn: 'sessions/handoffs/',
    sessions: sessions.filter((s) => s.artifacts.length > 0),
  };

  if (WRITE) {
    mkdirSync(CI_DIR, { recursive: true });
    writeFileSync(WITNESS_PATH, `${JSON.stringify(payload, null, 2)}\n`);
    console.log(`archived evidence for ${payload.sessions.length} session(s) → sessions/archive/${ARCHIVE_DATE}/`);
    console.log(`witness ${WITNESS_PATH}`);
  } else {
    console.log(JSON.stringify(payload, null, 2));
    console.log('\nDry run. Use --write to persist.');
  }
}

main();
