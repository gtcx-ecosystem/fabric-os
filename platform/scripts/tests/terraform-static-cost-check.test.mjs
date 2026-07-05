import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';

const cwd = new URL('../../..', import.meta.url);
const SCRIPT = 'platform/scripts/terraform-static-cost-check.mjs';

function runNode(args = [], env = {}) {
  return spawnSync('node', [SCRIPT, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
}

function parseJson(stdout) {
  assert.ok(stdout.trim().startsWith('{'), stdout);
  return JSON.parse(stdout);
}

// The "binary not found" guard only fires when terraform is genuinely absent —
// resolveCommand falls through TERRAFORM_BINARY -> PATH -> ~/.local/bin/terraform.
// On a machine with terraform installed it cannot be triggered hermetically, so
// that case runs only in terraform-less environments (e.g. CI without the tool).
function commandResolvable(command) {
  const result = spawnSync('sh', ['-lc', `command -v ${JSON.stringify(command)}`], {
    encoding: 'utf8',
  });
  return result.status === 0;
}

const terraformInstalled = commandResolvable('terraform');

describe('terraform static/cost lane guardrails', () => {
  it('documents the required and optional lane steps in --help', () => {
    const result = runNode(['--help']);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /fmt\/init\/validate/);
    assert.match(result.stdout, /tflint/);
    assert.match(result.stdout, /trivy/);
    assert.match(result.stdout, /[Ii]nfracost/);
  });

  it('rejects an unknown terraform environment before any tool runs', () => {
    const result = runNode(['--environment=not-a-real-env', '--json']);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Unknown Terraform environment: not-a-real-env/);
  });

  it(
    'rejects when the terraform binary cannot be resolved',
    { skip: terraformInstalled ? 'terraform installed here; not-found guard runs in terraform-less CI' : false },
    () => {
      const result = runNode(['--environment=staging', '--json'], {
        TERRAFORM_BINARY: '/nonexistent/terraform-binary-for-test',
      });

      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /Terraform binary not found/);
    }
  );

  it(
    'runs the full staging lane and skips absent optional scanners',
    { skip: process.env.GTCX_RUN_TF_LANE ? false : 'set GTCX_RUN_TF_LANE=1 to run the live terraform lane' },
    () => {
      const result = runNode(['--environment=staging', '--json'], {
        TFLINT_BINARY: '/nonexistent/tflint',
        TRIVY_BINARY: '/nonexistent/trivy',
        INFRACOST_BINARY: '/nonexistent/infracost',
      });

      assert.equal(result.status, 0, result.stderr);
      const witness = parseJson(result.stdout);
      assert.equal(witness.$schema, 'gtcx://fabric-os/terraform-static-cost-check/v1');
      assert.equal(witness.environment, 'staging');
      assert.deepEqual(witness.requiredSteps, [
        'terraform-fmt-check',
        'terraform-init-backend-false',
        'terraform-validate',
      ]);
      assert.deepEqual(witness.optionalSteps, [
        'tflint',
        'trivy-config',
        'infracost-breakdown',
      ]);

      const skipped = witness.steps.filter((step) => step.skipped);
      assert.ok(skipped.some((step) => step.id === 'tflint'));
      assert.ok(skipped.some((step) => step.id === 'trivy-config'));
      assert.ok(skipped.some((step) => step.id === 'infracost-breakdown'));
    }
  );
});
