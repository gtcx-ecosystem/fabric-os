#!/usr/bin/env node
/**
 * Fabric-os Ops status witness generator.
 * Reads ops/pm/ops-triage.json (canonical ops backlog) plus ops/pm/backlog.json
 * for active story / cross-repo refs, then produces
 * audit/evidence/ops-status-latest.json.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const TEST_ROOT = process.env.TEST_ROOT;
const TEST_OUT = process.env.TEST_OUT;
const BACKLOG_PATH = TEST_ROOT ? join(TEST_ROOT, 'backlog.json') : join(ROOT, 'ops/pm/backlog.json');
const TRIAGE_PATH = TEST_ROOT ? join(TEST_ROOT, 'ops-triage.json') : join(ROOT, 'ops/pm/ops-triage.json');
const SPRINT_PATH = TEST_ROOT ? join(TEST_ROOT, 'sprint.json') : join(ROOT, 'pm/roadmap/sprints/active.json');
const OUT_PATH = TEST_OUT ?? join(ROOT, 'audit/evidence/ops-status-latest.json');

const WRITE = process.argv.includes('--write');
const CHECK_TRIAGE = process.argv.includes('--check-triage');

function readJson(path) {
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8'));
}

const backlog = readJson(BACKLOG_PATH);
const triageDoc = readJson(TRIAGE_PATH);
const sprint = readJson(SPRINT_PATH);

if (!triageDoc?.items) {
  console.error('FAIL — ops/pm/ops-triage.json not found or missing items');
  process.exit(1);
}

const requiredFields = ['lane', 'priority', 'status', 'owner', 'acceptance', 'nextAction'];

const items = triageDoc.items.map((t) => {
  const missing = requiredFields.filter((f) => t[f] == null || t[f] === '');
  return {
    id: t.id,
    title: t.title ?? null,
    lane: t.lane ?? null,
    priority: t.priority ?? null,
    status: t.status ?? 'open',
    owner: t.owner ?? null,
    blockedBy: Array.isArray(t.blockedBy) ? t.blockedBy : [],
    acceptance: t.acceptance ?? null,
    witness: t.witness ?? null,
    nextAction: t.nextAction ?? null,
    triageGap: missing.length > 0 ? missing : null,
  };
});

// Inherit active story from product backlog if not already in triage.
if (backlog?.active?.storyId) {
  const existing = items.find((i) => i.id === backlog.active.storyId);
  if (!existing) {
    items.unshift({
      id: backlog.active.storyId,
      title: backlog.active.title ?? null,
      lane: 'secas',
      priority: 'P0',
      status: backlog.active.status ?? 'in_progress',
      owner: backlog.active.owner ?? null,
      blockedBy: [],
      acceptance: 'Active P22 story acceptance',
      witness: null,
      nextAction: 'Follow launch-focus active work set',
      triageGap: null,
    });
  }
}

// Add cross-repo refs from product backlog if they are not already tracked.
for (const ref of backlog?.crossRepoRefs ?? []) {
  if (!ref?.id || items.some((i) => i.id === ref.id)) continue;
  items.push({
    id: ref.id,
    title: `Cross-repo ref: ${ref.id}`,
    lane: 'cross-repo',
    priority: 'P2',
    status: ref.status ?? 'open',
    owner: ref.ownerRepo ?? null,
    blockedBy: [],
    acceptance: 'Cross-repo reference closed or converted to triage item',
    witness: null,
    nextAction: 'Add to ops/pm/ops-triage.json with full metadata',
    triageGap: ['lane', 'priority', 'acceptance', 'nextAction'],
  });
}

const untriaged = items.filter((i) => i.triageGap);
const lanes = {};
for (const item of items) {
  if (!lanes[item.lane]) lanes[item.lane] = { open: 0, blocked: 0, in_progress: 0, ready: 0, done: 0 };
  const bucket =
    item.status === 'in_progress'
      ? 'in_progress'
      : item.status === 'blocked'
        ? 'blocked'
        : item.status === 'ready'
          ? 'ready'
          : item.status === 'done'
            ? 'done'
            : 'open';
  lanes[item.lane][bucket]++;
}

const blockers = items
  .filter((i) => i.status === 'blocked' || i.blockedBy.length > 0)
  .map((i) => ({ id: i.id, reason: i.blockedBy.join('; ') || 'status blocked' }));

const ok = untriaged.length === 0 && items.length > 0;

const witness = {
  schema: 'gtcx://audit/ops-status/v1',
  repo: triageDoc.repo ?? backlog?.repo ?? 'fabric-os',
  updated: new Date().toISOString(),
  sprint: sprint?.sprintId ?? null,
  triageComplete: triageDoc.triageComplete === true && untriaged.length === 0,
  ok,
  summary: {
    totalOpen: items.length,
    untriaged: untriaged.length,
    p0: items.filter((i) => i.priority === 'P0').length,
    blocked: blockers.length,
  },
  lanes,
  items,
  blockers,
};

if (CHECK_TRIAGE) {
  for (const u of untriaged) {
    console.log(`UNTRIAGED ${u.id}: ${u.triageGap.join(', ')}`);
  }
  console.log(`\n${untriaged.length === 0 ? 'PASS' : 'FAIL'} — ops triage`);
  process.exit(untriaged.length === 0 ? 0 : 1);
}

if (WRITE) {
  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, `${JSON.stringify(witness, null, 2)}\n`);
}

for (const [lane, counts] of Object.entries(lanes)) {
  console.log(
    `${lane}: open=${counts.open} ready=${counts.ready} in_progress=${counts.in_progress} blocked=${counts.blocked} done=${counts.done}`,
  );
}
console.log(`\n${ok ? 'PASS' : 'FAIL'} — ops status (${items.length} open, ${untriaged.length} untriaged, ${blockers.length} blocked)`);
if (WRITE) console.log(`witness: ${OUT_PATH}`);
process.exit(ok ? 0 : 1);
