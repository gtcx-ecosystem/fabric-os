import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { describe, it } from 'node:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const SCRIPT = 'platform/scripts/qasc-dslc-ship-fleet-parity.mjs';

function run(...args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 30 * 1024 * 1024,
  });
}

describe('QASC/DSLC/SHIP fleet parity', () => {
  it('classifies fabric-os as the Fabric provider', () => {
    const result = run('--repos', 'fabric-os', '--json');
    assert.equal(result.status, 0, result.stderr);
    const witness = JSON.parse(result.stdout);

    assert.equal(witness.ownerRepo, 'fabric-os');
    assert.equal(witness.commandHealth.ok, true);
    assert.equal(witness.strictParity.ok, true);
    assert.equal(witness.strictPass, true);
    assert.equal(witness.results[0].classification, 'fabric-provider');
    assert.equal(witness.results[0].valid, true);
  });

  it('classifies gtcx-os as local-complete reference implementation', () => {
    const result = run('--repos', 'gtcx-os', '--json');
    assert.equal(result.status, 0, result.stderr);
    const witness = JSON.parse(result.stdout);

    assert.equal(witness.commandHealth.ok, true);
    assert.equal(witness.strictParity.ok, true);
    assert.equal(witness.strictPass, true);
    assert.equal(witness.results[0].classification, 'local-complete');
    assert.equal(witness.results[0].valid, true);
    assert.deepEqual(witness.results[0].local.missingLocalScripts, []);
  });

  it('accepts delegated parity only with benchmark decisions', () => {
    const result = run('--repos', 'baseline-os', '--json');
    assert.equal(result.status, 0, result.stderr);
    const witness = JSON.parse(result.stdout);

    assert.equal(witness.strictPass, true);
    assert.equal(witness.results[0].classification, 'delegated');
    assert.deepEqual(witness.results[0].delegated.protocolsComplete, {
      qasc: true,
      dslc: true,
      ship: true,
    });
  });

  it('exposes gaps without failing advisory scans', (t) => {
    const fixture = mkdtempSync(join(tmpdir(), 'qasc-parity-'));
    t.after(() => rmSync(fixture, { recursive: true, force: true }));

    const repo = 'bridge-os';
    const repoRoot = join(fixture, repo);
    mkdirSync(repoRoot, { recursive: true });
    writeFileSync(join(repoRoot, 'package.json'), `${JSON.stringify({ scripts: {} }, null, 2)}\n`);

    const spec = {
      version: 'test',
      activeRepos: [repo],
      providerRepos: {},
      localCompleteRequirements: {
        scripts: ['qasc:repo', 'dslc:release', 'ship:release'],
        specs: ['machine/spec/qasc-contract.json', 'machine/spec/dslc-contract.json', 'machine/spec/ship-contract.json'],
        witnesses: ['audit/evidence/qasc-repo-latest.json'],
        anyShipWitness: ['audit/evidence/ship-release-latest.json'],
      },
      delegatedRequirements: {
        pinFiles: ['machine/spec/aaas-audit-contract.pin.json'],
        scriptsAny: {
          qasc: ['qasc:repo'],
          dslc: ['dslc:release'],
          ship: ['ship:release'],
        },
        witnessesAny: {
          qasc: ['audit/evidence/qasc-repo-latest.json'],
          dslc: ['audit/evidence/dslc-release-latest.json'],
          ship: ['audit/evidence/ship-release-latest.json'],
        },
      },
    };
    const specPath = join(fixture, 'parity-spec.json');
    writeFileSync(specPath, `${JSON.stringify(spec, null, 2)}\n`);

    const advisory = run('--fleet-root', fixture, '--spec', specPath, '--repos', repo, '--json');
    assert.equal(advisory.status, 0, advisory.stderr);
    const witness = JSON.parse(advisory.stdout);

    assert.equal(witness.commandHealth.ok, true);
    assert.equal(witness.strictParity.ok, false);
    assert.equal(witness.strictPass, false);
    assert.equal(witness.results[0].classification, 'gap');
    assert.equal(witness.results[0].valid, false);

    const strict = run('--fleet-root', fixture, '--spec', specPath, '--repos', repo, '--json', '--strict');
    assert.equal(strict.status, 1);
  });

  it('rejects repositories outside the versioned parity denominator', () => {
    const result = run('--repos', 'unknown-os', '--json');
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /outside QASC\/DSLC\/SHIP parity denominator/);
  });
});
