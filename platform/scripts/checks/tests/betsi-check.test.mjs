import { test } from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { evaluate, runCheck } from '../betsi-check.mjs';

function repoWith({ planted }) {
  const root = mkdtempSync(join(tmpdir(), 'betsi-'));
  mkdirSync(join(root, 'machine/spec'), { recursive: true });
  mkdirSync(join(root, 'docs'), { recursive: true });
  writeFileSync(join(root, 'docs/real-policy.md'), '# real');
  const contract = {
    repo: 'test',
    targetStage: 'S1',
    domains: {
      S: { stage: 'S1', artifacts: [{ family: 'S1', path: 'docs/real-policy.md' }] },
    },
  };
  if (planted) contract.domains.S.artifacts.push({ family: 'S2', path: 'docs/does-not-exist.md' });
  writeFileSync(join(root, 'machine/spec/betsi-contract.pin.json'), JSON.stringify(contract));
  return root;
}

test('resolving evidence -> satisfied, ok', () => {
  const root = repoWith({ planted: false });
  const r = runCheck({ repoRoot: root });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.achievedStage, 'S1');
});

test('planted non-resolving evidence path -> gap, FAILS (honesty gate)', () => {
  const root = repoWith({ planted: true });
  const r = runCheck({ repoRoot: root });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.achievedStage, 'below-target');
  assert.ok(r.domains[0].gaps.some((g) => g.includes('does-not-exist')));
});

test('no contract -> S0 unprovisioned, not a failure', () => {
  const root = mkdtempSync(join(tmpdir(), 'betsi-none-'));
  const r = runCheck({ repoRoot: root });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.achievedStage, 'S0');
});

test('evaluate marks a domain unsatisfied when any artifact is missing', () => {
  const r = evaluate('/nonexistent-root', {
    repo: 't',
    targetStage: 'S1',
    domains: { T: { stage: 'S1', artifacts: [{ family: 'T1', path: 'nope.md' }] } },
  });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.domains[0].satisfied, false);
});
