import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const cwd = new URL('../../..', import.meta.url);

function run(script, args = []) {
  return spawnSync('node', [`platform/scripts/${script}`, ...args], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
}

describe('deployment surface-sync check (fabric-os loaded surfaces)', () => {
  it('passes: loaded surfaces reference the SoR at its current version', () => {
    const r = run('deployment-surface-sync-check.mjs', ['--json']);
    assert.equal(r.status, 0, r.stderr);
    const w = JSON.parse(r.stdout);
    assert.equal(w.$schema, 'gtcx://fabric-os/deployment-surface-sync-check/v1');
    assert.equal(w.ok, true);
    assert.ok(Array.isArray(w.gates) && w.gates.length > 0);
    // every gate must pass for the loaded-surface guarantee to hold
    assert.ok(w.gates.every((g) => g.ok === true), JSON.stringify(w.gates.filter((g) => !g.ok)));
    // the version-sync gate is the anti-drift mechanism — it must exist
    assert.ok(w.gates.some((g) => g.id.includes('version-synced')));
  });
});

describe('deployment fleet surface-sync coverage', () => {
  it('reports coverage and lists the fabric-os control-plane as loading', () => {
    const r = run('deployment-fleet-surface-sync.mjs', ['--json']);
    assert.equal(r.status, 0, r.stderr);
    const w = JSON.parse(r.stdout);
    assert.equal(w.$schema, 'gtcx://fabric-os/deployment-fleet-surface-sync/v1');
    assert.equal(typeof w.coveragePct, 'number');
    const fabric = w.repos.find((x) => x.repo === 'fabric-os');
    assert.ok(fabric?.loadsStrategy, 'fabric-os must always load the strategy');
  });

  it('--min is a no-regression floor: passes at/below current, fails above', () => {
    const base = JSON.parse(run('deployment-fleet-surface-sync.mjs', ['--json']).stdout);
    const cov = base.coveragePct;
    // at or below current coverage → pass
    assert.equal(run('deployment-fleet-surface-sync.mjs', ['--min', String(cov)]).status, 0);
    // above current coverage → fail (proves the ratchet catches regressions)
    assert.equal(run('deployment-fleet-surface-sync.mjs', ['--min', String(cov + 5)]).status, 1);
  });
});

describe('rollout tool safety', () => {
  it('dry-run writes nothing and reports a mode of dry-run', () => {
    const r = run('rollout-deployment-strategy.mjs', ['--json']);
    assert.equal(r.status, 0, r.stderr);
    const w = JSON.parse(r.stdout);
    assert.equal(w.mode, 'dry-run');
    assert.ok(Array.isArray(w.results));
  });

  it('refuses --apply on a dirty working tree (safe by construction)', () => {
    // build a throwaway git repo with the fleet layout and a dirty tree
    const root = mkdtempSync(join(tmpdir(), 'rollout-guard-'));
    try {
      const repo = join(root, 'dirty-os');
      mkdirSync(join(repo, '.agent'), { recursive: true });
      writeFileSync(join(repo, '.agent', 'targets.json'), JSON.stringify({ targets: [] }));
      writeFileSync(join(repo, 'package.json'), JSON.stringify({ scripts: { 'agent:sync': 'true' } }));
      spawnSync('git', ['init', '-q'], { cwd: repo });
      spawnSync('git', ['add', '-A'], { cwd: repo });
      spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'init'], {
        cwd: repo,
      });
      // dirty the tree
      writeFileSync(join(repo, 'wip.txt'), 'uncommitted work');

      // a matrix that points at our throwaway repo, resolved relative to a fake fabric-os
      const fabric = join(root, 'fabric-os');
      mkdirSync(join(fabric, 'machine', 'spec'), { recursive: true });
      mkdirSync(join(fabric, 'platform', 'scripts'), { recursive: true });
      writeFileSync(
        join(fabric, 'machine', 'spec', 'deployment-fleet-matrix.json'),
        JSON.stringify({
          repos: [{ repo: 'dirty-os', role: 'runtime-service', owner: 'dirty-os' }],
          roles: { 'runtime-service': { description: 'x' } },
        }),
      );
      // copy the real script into the fake fabric-os so its ../ resolution finds dirty-os
      const src = new URL('../rollout-deployment-strategy.mjs', import.meta.url);
      spawnSync('cp', [src.pathname, join(fabric, 'platform', 'scripts', 'rollout-deployment-strategy.mjs')]);

      const r = spawnSync(
        'node',
        ['platform/scripts/rollout-deployment-strategy.mjs', '--apply', '--repo', 'dirty-os', '--json'],
        { cwd: fabric, encoding: 'utf8' },
      );
      const w = JSON.parse(r.stdout);
      const entry = w.results.find((x) => x.repo === 'dirty-os');
      assert.equal(entry.tier, 'dirty-skip', 'must refuse a dirty tree under --apply');
      assert.equal(w.dirtySkipped, 1);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
