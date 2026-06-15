import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const FIXTURE = join(ROOT, 'platform/scripts/tests/fixtures/ops-status');
const SCRIPT = join(ROOT, 'platform/scripts/ops-status-write.mjs');

function setup({ backlog, triage, sprint }) {
  rmSync(FIXTURE, { recursive: true, force: true });
  mkdirSync(FIXTURE, { recursive: true });
  writeFileSync(join(FIXTURE, 'backlog.json'), JSON.stringify(backlog));
  writeFileSync(join(FIXTURE, 'ops-triage.json'), JSON.stringify(triage));
  writeFileSync(join(FIXTURE, 'sprint.json'), JSON.stringify(sprint));
}

function run(args, env = {}) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, TEST_ROOT: FIXTURE, ...env },
  });
}

describe('ops-status-write', () => {
  it('fails when triage file is missing', () => {
    rmSync(FIXTURE, { recursive: true, force: true });
    mkdirSync(FIXTURE, { recursive: true });
    writeFileSync(join(FIXTURE, 'backlog.json'), '{}');
    const r = run(['--check-triage']);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /ops-triage\.json not found/);
  });

  it('reports untriaged items missing required fields', () => {
    setup({
      backlog: { repo: 'fabric-os', active: null, crossRepoRefs: [] },
      triage: {
        items: [{ id: 'S-1', status: 'open' }],
      },
      sprint: { sprintId: 'SPR-TEST' },
    });
    const r = run(['--check-triage']);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /UNTRIAGED S-1/);
  });

  it('passes when all triage items are complete', () => {
    setup({
      backlog: { repo: 'fabric-os', active: null, crossRepoRefs: [] },
      triage: {
        items: [
          {
            id: 'S-1',
            lane: 'secas',
            priority: 'P0',
            status: 'in_progress',
            owner: 'security-operator',
            blockedBy: [],
            acceptance: 'Done',
            witness: null,
            nextAction: 'Act',
          },
        ],
      },
      sprint: { sprintId: 'SPR-TEST' },
    });
    const r = run(['--check-triage']);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /PASS — ops triage/);
  });

  it('writes a witness file from triage and sprint', () => {
    setup({
      backlog: { repo: 'fabric-os', active: null, crossRepoRefs: [] },
      triage: {
        items: [
          {
            id: 'S-1',
            title: 'Known',
            lane: 'secas',
            priority: 'P0',
            status: 'in_progress',
            owner: 'security-operator',
            blockedBy: [],
            acceptance: 'Done',
            witness: 'audit/evidence/x.json',
            nextAction: 'Act',
          },
        ],
      },
      sprint: { sprintId: 'SPR-TEST' },
    });
    const out = join(FIXTURE, 'ops-status-latest.json');
    const r = run(['--write'], { TEST_OUT: out });
    assert.equal(r.status, 0);
    assert.ok(existsSync(out));
    const witness = JSON.parse(readFileSync(out, 'utf8'));
    assert.equal(witness.repo, 'fabric-os');
    assert.equal(witness.sprint, 'SPR-TEST');
    assert.equal(witness.items[0].id, 'S-1');
    assert.equal(witness.lanes.secas.in_progress, 1);
  });

  it('inherits active story from backlog when not in triage', () => {
    setup({
      backlog: {
        repo: 'fabric-os',
        active: { storyId: 'S-2', title: 'Active', status: 'in_progress', owner: 'bot' },
        crossRepoRefs: [],
      },
      triage: { items: [] },
      sprint: { sprintId: 'SPR-TEST' },
    });
    const out = join(FIXTURE, 'ops-status-latest.json');
    const r = run(['--write'], { TEST_OUT: out });
    assert.equal(r.status, 0);
    const witness = JSON.parse(readFileSync(out, 'utf8'));
    assert.ok(witness.items.some((i) => i.id === 'S-2'));
  });

  it('adds unknown cross-repo refs as untriaged', () => {
    setup({
      backlog: {
        repo: 'fabric-os',
        active: null,
        crossRepoRefs: [{ id: 'XR-UNKNOWN', ownerRepo: 'markets-os', status: 'open', traceId: null }],
      },
      triage: { items: [] },
      sprint: { sprintId: 'SPR-TEST' },
    });
    const r = run(['--check-triage']);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /UNTRIAGED XR-UNKNOWN/);
  });
});
