#!/usr/bin/env node
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const FABRIC_ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '../../../../..');
const LIB = join(FABRIC_ROOT, '../baseline-os/platform/scripts/agent/lib/session-git-artifacts.mjs');

test('collectGitSessionArtifacts catalogs commits and paths', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'session-git-artifacts-'));
  execSync('git init', { cwd: dir });
  execSync('git config user.email "test@test.com"', { cwd: dir });
  execSync('git config user.name "Test"', { cwd: dir });
  writeFileSync(join(dir, 'README.md'), '# test\n');
  execSync('git add README.md && git commit -m "init"', { cwd: dir, shell: true });
  writeFileSync(join(dir, 'new-file.txt'), 'hello\n');

  const { collectGitSessionArtifacts, gitArtifactsToRollup } = await import(LIB);
  const artifacts = collectGitSessionArtifacts(dir, '2020-01-01T00:00:00.000Z');
  assert.ok(artifacts.commits.length >= 1);
  assert.ok(artifacts.paths.some((p) => p.path.includes('new-file.txt')));
  const rollup = gitArtifactsToRollup(artifacts, {
    categories: [
      { id: 'commits', label: 'Commits' },
      { id: 'artifacts', label: 'Files' },
    ],
  });
  assert.ok(rollup.commits?.count >= 1);
  assert.ok(rollup.artifacts?.count >= 1);
});

test('session-open-items wrapper runs in fabric-os', () => {
  const script = join(FABRIC_ROOT, 'platform/scripts/ecosystem/session/session-open-items.mjs');
  const r = spawnSync(process.execPath, [script, '--no-persist'], {
    cwd: FABRIC_ROOT,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Tracked items by category|Session open items/);
});
