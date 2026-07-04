#!/usr/bin/env node
/**
 * Verify the current AWS caller is a scoped deploy identity.
 *
 * This intentionally rejects account root. It is run by the CodeBuild deploy
 * runner before plan/apply work so root workstation credentials cannot silently
 * become the steady-state deployment path.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const DEFAULT_OUT = 'audit/evidence/deploy-identity-check-latest.json';
const DEFAULT_ROLE_PATTERN =
  '^gtcx-(staging|production)-(deploy-executor|shared-deploy)$';

function parseArgs(argv) {
  const args = {
    json: false,
    write: false,
    rolePattern: process.env.DEPLOY_IDENTITY_ROLE_PATTERN ?? DEFAULT_ROLE_PATTERN,
  };

  for (const arg of argv) {
    if (arg === '--') continue;
    else if (arg === '--json') args.json = true;
    else if (arg === '--write') args.write = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg.startsWith('--role-pattern=')) args.rolePattern = arg.slice('--role-pattern='.length);
    else if (arg.startsWith('--fixture-arn=')) args.fixtureArn = arg.slice('--fixture-arn='.length);
    else if (arg.startsWith('--out=')) args.out = arg.slice('--out='.length);
    else throw new Error(`Unknown argument: ${arg}`);
  }

  return args;
}

function usage() {
  return `Usage:
  pnpm deployment:identity:check -- --json
  node platform/scripts/deploy-identity-check.mjs --fixture-arn=arn:aws:sts::123456789012:assumed-role/gtcx-staging-deploy-executor/session --json

Rejects account root and requires the caller role to match DEPLOY_IDENTITY_ROLE_PATTERN.
Default role pattern: ${DEFAULT_ROLE_PATTERN}

The standalone gtcx-deploy role is intentionally not in the default allowlist.
Use an environment-scoped CodeBuild executor role for steady-state deploys, or
override DEPLOY_IDENTITY_ROLE_PATTERN only for a documented bootstrap witness.`;
}

function runSts() {
  const result = spawnSync('aws', ['sts', 'get-caller-identity', '--output', 'json'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024,
  });

  if (result.status !== 0) {
    return {
      ok: false,
      error: 'aws sts get-caller-identity failed',
      status: result.status,
      stderr: result.stderr,
    };
  }

  try {
    return { ok: true, identity: JSON.parse(result.stdout) };
  } catch (error) {
    return {
      ok: false,
      error: `failed to parse aws sts output: ${error.message}`,
      status: result.status,
      stderr: result.stderr,
    };
  }
}

function roleNameFromArn(arn) {
  const assumed = arn.match(/^arn:aws:sts::\d+:assumed-role\/([^/]+)\//);
  if (assumed) return assumed[1];

  const iamRole = arn.match(/^arn:aws:iam::\d+:role\/(.+)$/);
  if (iamRole) return iamRole[1].split('/').pop();

  return null;
}

function evaluateIdentity({ arn, account, userId, rolePattern }) {
  const roleRegex = new RegExp(rolePattern);
  const isRoot = /^arn:aws:iam::\d+:root$/.test(arn);
  const roleName = roleNameFromArn(arn);
  const roleAllowed = Boolean(roleName && roleRegex.test(roleName));
  const ok = !isRoot && roleAllowed;

  let reason = 'environment-scoped deploy role accepted';
  if (isRoot) reason = 'account root is forbidden for deploy execution';
  else if (!roleName) reason = 'caller is not an IAM role or assumed role';
  else if (!roleAllowed) reason = `role ${roleName} does not match deploy role pattern`;

  return {
    ok,
    account,
    arn,
    userId,
    roleName,
    isRoot,
    roleAllowed,
    reason,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage());
    return 0;
  }

  const sts = args.fixtureArn
    ? {
        ok: true,
        identity: {
          Account: args.fixtureArn.match(/::(\d+):/)?.[1] ?? '000000000000',
          Arn: args.fixtureArn,
          UserId: 'fixture',
        },
      }
    : runSts();

  const identity = sts.ok
    ? evaluateIdentity({
        arn: sts.identity.Arn,
        account: sts.identity.Account,
        userId: sts.identity.UserId,
        rolePattern: args.rolePattern,
      })
    : {
        ok: false,
        account: null,
        arn: null,
        userId: null,
        roleName: null,
        isRoot: false,
        roleAllowed: false,
        reason: sts.error,
      };

  const witness = {
    $schema: 'gtcx://fabric-os/deploy-identity-check/v1',
    repo: 'fabric-os',
    generatedAt: new Date().toISOString(),
    ok: identity.ok,
    expectedRolePattern: args.rolePattern,
    identity,
    sts: sts.ok
      ? { status: 0 }
      : {
          status: sts.status ?? 1,
          stderr: String(sts.stderr ?? '').slice(0, 2000),
        },
  };

  if (args.write) {
    const out = join(ROOT, args.out ?? DEFAULT_OUT);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, `${JSON.stringify(witness, null, 2)}\n`);
  }

  if (args.json || args.write) console.log(JSON.stringify(witness, null, 2));
  else {
    console.log(`Deploy identity: ${witness.ok ? 'PASS' : 'FAIL'}`);
    console.log(identity.reason);
  }

  return witness.ok ? 0 : 1;
}

try {
  process.exit(main());
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
