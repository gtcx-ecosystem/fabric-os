import { test } from 'node:test';
import assert from 'node:assert';

import { validateFramework, validateContract, validateFleetConsistency } from '../betsi-validate.mjs';

const goodFw = {
  honestyRule: 'x',
  maturityStages: [{ id: 'S0' }, { id: 'S1' }, { id: 'S2' }, { id: 'S3' }, { id: 'S4' }],
  domains: ['B', 'E', 'T', 'S', 'I'].map((id) => ({ id, families: [{ id: `${id}1`, evidenceType: 'x', standardRefs: [] }] })),
};

test('well-formed framework passes', () => {
  assert.deepStrictEqual(validateFramework(goodFw), []);
});

test('framework missing a domain fails', () => {
  const fw = { ...goodFw, domains: goodFw.domains.slice(0, 4) };
  assert.ok(validateFramework(fw).some((e) => e.includes('missing domain')));
});

test('framework domain without families fails', () => {
  const fw = { ...goodFw, domains: goodFw.domains.map((d) => (d.id === 'B' ? { id: 'B', families: [] } : d)) };
  assert.ok(validateFramework(fw).some((e) => e.includes('no families')));
});

test('contract with invalid stage fails', () => {
  assert.ok(validateContract({ repo: 'x', targetStage: 'S9', domains: {} }).some((e) => e.includes('invalid targetStage')));
});

test('contract missing required key fails', () => {
  assert.ok(validateContract({ repo: 'x' }).some((e) => e.includes('missing')));
});

test('fleet consistency: index overstating a missing repo -> error', () => {
  const errs = validateFleetConsistency('/nonexistent', { repos: { 'ghost-repo': { stage: 'S1' } } });
  assert.ok(errs.some((e) => e.includes('ghost-repo') && e.includes('no contract')));
});
