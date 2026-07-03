#!/usr/bin/env node
/**
 * Terraform static/cost lane.
 *
 * Required checks run with Terraform. Optional scanners run when installed and
 * configured so CI can adopt tflint/trivy/Infracost without making local agents
 * fail on missing workstation tools.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const DEFAULT_OUT = 'audit/evidence/terraform-static-cost-check-latest.json';

function parseArgs(argv) {
  const args = {
    environment: process.env.DEPLOY_ENVIRONMENT ?? process.env.ENVIRONMENT ?? 'staging',
    write: false,
    json: false,
  };

  for (const arg of argv) {
    if (arg === '--') continue;
    if (arg === '--write') args.write = true;
    else if (arg === '--json') args.json = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg.startsWith('--environment=')) args.environment = arg.slice('--environment='.length);
    else if (arg.startsWith('--out=')) args.out = arg.slice('--out='.length);
    else throw new Error(`Unknown argument: ${arg}`);
  }

  return args;
}

function usage() {
  return `Usage:
  pnpm terraform:lane:check -- --environment=staging --json
  pnpm terraform:lane:check:write -- --environment=production

Runs Terraform fmt/init/validate plus optional tflint, trivy, and Infracost
when those tools and required credentials are available.`;
}

function redact(value) {
  return String(value ?? '')
    .replace(/(AWS_ACCESS_KEY_ID=)[^\s]+/g, '$1[redacted]')
    .replace(/(AWS_SECRET_ACCESS_KEY=)[^\s]+/g, '$1[redacted]')
    .replace(/(AWS_SESSION_TOKEN=)[^\s]+/g, '$1[redacted]')
    .replace(/(INFRACOST_API_KEY=)[^\s]+/g, '$1[redacted]')
    .replace(/(token|password|secret|apikey|api_key)["'=:\s]+[^"',\s]+/gi, '$1=[redacted]');
}

function truncate(value, max = 4000) {
  const text = redact(value);
  if (text.length <= max) return text;
  const half = Math.floor(max / 2);
  return `${text.slice(0, half)}\n[truncated middle]\n${text.slice(-half)}`;
}

function commandExists(command) {
  if (!command) return false;
  if (isAbsolute(command)) return existsSync(command);
  const result = spawnSync('sh', ['-lc', `command -v ${JSON.stringify(command)}`], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return result.status === 0;
}

function resolveCommand(envName, fallback, extraCandidates = []) {
  const candidates = [process.env[envName], fallback, ...extraCandidates].filter(Boolean);
  return candidates.find(commandExists) ?? null;
}

function runStep({ id, command, args = [], cwd = ROOT, optional = false, skipReason = null }) {
  const record = {
    id,
    command: command ? [command, ...args] : [],
    cwd,
    optional,
    skipped: Boolean(skipReason),
    skipReason,
    status: null,
    stdout: '',
    stderr: '',
  };

  if (skipReason) return record;

  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });

  record.status = result.status;
  record.signal = result.signal;
  record.stdout = truncate(result.stdout);
  record.stderr = truncate(result.stderr);
  if (result.error) record.error = result.error.message;
  return record;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage());
    return 0;
  }

  const envDir = join(ROOT, 'deploy/terraform/environments', args.environment);
  if (!existsSync(envDir)) throw new Error(`Unknown Terraform environment: ${args.environment}`);

  const terraform = resolveCommand('TERRAFORM_BINARY', 'terraform', [
    join(process.env.HOME ?? '', '.local/bin/terraform'),
  ]);
  if (!terraform) throw new Error('Terraform binary not found; set TERRAFORM_BINARY');

  const tflint = resolveCommand('TFLINT_BINARY', 'tflint');
  const trivy = resolveCommand('TRIVY_BINARY', 'trivy');
  const infracost = resolveCommand('INFRACOST_BINARY', 'infracost');
  const outRel = args.out ?? DEFAULT_OUT;
  const out = join(ROOT, outRel);
  const infracostOut = join('/tmp', `fabric-${args.environment}-infracost.json`);

  const steps = [
    runStep({
      id: 'terraform-fmt-check',
      command: terraform,
      args: ['fmt', '-check', '-recursive', '.'],
      cwd: envDir,
    }),
    runStep({
      id: 'terraform-init-backend-false',
      command: terraform,
      args: ['init', '-backend=false', '-input=false'],
      cwd: envDir,
    }),
    runStep({
      id: 'terraform-validate',
      command: terraform,
      args: ['validate'],
      cwd: envDir,
    }),
    runStep({
      id: 'tflint',
      command: tflint,
      args: ['--chdir', envDir],
      optional: true,
      skipReason: tflint ? null : 'tflint not installed',
    }),
    runStep({
      id: 'trivy-config',
      command: trivy,
      args: ['config', '--exit-code', '1', '--severity', 'HIGH,CRITICAL', 'deploy/terraform'],
      optional: true,
      skipReason: trivy ? null : 'trivy not installed',
    }),
    runStep({
      id: 'infracost-breakdown',
      command: infracost,
      args: ['breakdown', '--path', envDir, '--format', 'json', '--out-file', infracostOut],
      optional: true,
      skipReason: !infracost
        ? 'infracost not installed'
        : process.env.INFRACOST_API_KEY
          ? null
          : 'INFRACOST_API_KEY not set',
    }),
  ];

  const ok = steps.every((step) => step.skipped || step.status === 0);
  const witness = {
    $schema: 'gtcx://fabric-os/terraform-static-cost-check/v1',
    repo: 'fabric-os',
    generatedAt: new Date().toISOString(),
    environment: args.environment,
    ok,
    requiredSteps: steps.filter((step) => !step.optional).map((step) => step.id),
    optionalSteps: steps.filter((step) => step.optional).map((step) => step.id),
    steps,
  };

  if (args.write) {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, `${JSON.stringify(witness, null, 2)}\n`);
  }

  if (args.json || args.write) {
    console.log(JSON.stringify(witness, null, 2));
  } else {
    console.log(`Terraform static/cost lane: ${ok ? 'PASS' : 'FAIL'}`);
    for (const step of steps) {
      const status = step.skipped ? `SKIP (${step.skipReason})` : step.status === 0 ? 'PASS' : 'FAIL';
      console.log(`${status} ${step.id}`);
    }
  }

  return ok ? 0 : 1;
}

try {
  process.exit(main());
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
