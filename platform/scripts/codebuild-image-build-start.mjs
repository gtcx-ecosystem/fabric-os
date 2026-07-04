#!/usr/bin/env node
/**
 * Starts, or dry-runs, an AWS CodeBuild image publication job.
 *
 * This is the GitHub Actions/GHCR-independent path for publishing owner-repo
 * container images into AWS ECR. It packages the requested source checkout as
 * an S3 source ZIP, starts the deploy executor with Docker privileged mode, and
 * passes deploy/codebuild/image-buildspec.yml inline as the buildspec override.
 */
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(ROOT, 'audit/evidence/codebuild-image-build-start-latest.json');
const BUILDSPEC_PATH = join(ROOT, 'deploy/codebuild/image-buildspec.yml');
const DEFAULT_REGION = 'af-south-1';
const DEFAULT_BUCKET = 'gtcx-config-records-af-south-1';
const DEFAULT_PROJECT = 'gtcx-staging-deploy-executor';
const DEFAULT_COMPUTE_TYPE = 'BUILD_GENERAL1_MEDIUM';
const DEFAULT_REGISTRY = '348389439381.dkr.ecr.af-south-1.amazonaws.com';

function parseArgs(argv) {
  const args = {
    environment: 'staging',
    region: DEFAULT_REGION,
    bucket: DEFAULT_BUCKET,
    projectName: DEFAULT_PROJECT,
    computeType: DEFAULT_COMPUTE_TYPE,
    registry: DEFAULT_REGISTRY,
    context: '.',
    execute: false,
    write: false,
    json: false,
    allowDirty: false,
  };

  for (const arg of argv) {
    if (arg === '--') continue;
    if (arg === '--execute') args.execute = true;
    else if (arg === '--write') args.write = true;
    else if (arg === '--json') args.json = true;
    else if (arg === '--allow-dirty') args.allowDirty = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg.startsWith('--environment=')) args.environment = arg.slice('--environment='.length);
    else if (arg.startsWith('--region=')) args.region = arg.slice('--region='.length);
    else if (arg.startsWith('--bucket=')) args.bucket = arg.slice('--bucket='.length);
    else if (arg.startsWith('--key-prefix=')) args.keyPrefix = arg.slice('--key-prefix='.length);
    else if (arg.startsWith('--project-name=')) args.projectName = arg.slice('--project-name='.length);
    else if (arg.startsWith('--compute-type=')) args.computeType = arg.slice('--compute-type='.length);
    else if (arg.startsWith('--registry=')) args.registry = arg.slice('--registry='.length);
    else if (arg.startsWith('--source-dir=')) args.sourceDir = arg.slice('--source-dir='.length);
    else if (arg.startsWith('--dockerfile=')) args.dockerfile = arg.slice('--dockerfile='.length);
    else if (arg.startsWith('--context=')) args.context = arg.slice('--context='.length);
    else if (arg.startsWith('--repository=')) args.repository = arg.slice('--repository='.length);
    else if (arg.startsWith('--tag=')) args.tag = arg.slice('--tag='.length);
    else throw new Error(`Unknown argument: ${arg}`);
  }

  return args;
}

function usage() {
  return `Usage:
  pnpm deployment:codebuild:image:start -- --source-dir=../compliance-os --dockerfile=platform/services/vxa-api/Dockerfile --repository=gtcx-compliance-os-vxa-api --tag=staging-remediate-20260704 --write
  pnpm deployment:codebuild:image:start -- --source-dir=../compliance-os --dockerfile=platform/services/vxa-api/Dockerfile --repository=gtcx-compliance-os-vxa-api --tag=staging-remediate-20260704 --execute --write

Required:
  --source-dir     Owner repo checkout to package as CodeBuild S3 source.
  --dockerfile     Dockerfile path relative to source-dir.
  --repository     ECR repository name. Must start with gtcx- for current deploy executor IAM.
  --tag            ECR image tag.

Notes:
  - Default is dry-run; no S3 upload or CodeBuild call is made without --execute.
  - Source checkout must be clean for --execute unless --allow-dirty is passed.
  - GitHub Actions and GHCR are not used.`;
}

function run(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: options.cwd ?? ROOT,
    input: options.input,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 20,
  });
}

function required(value, name) {
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function resolveFromRoot(path) {
  return isAbsolute(path) ? path : resolve(ROOT, path);
}

function assertSafeRepository(repository) {
  if (!/^gtcx-[a-z0-9][a-z0-9./_-]*$/i.test(repository)) {
    throw new Error('--repository must start with gtcx- for the current deploy executor IAM boundary');
  }
}

function assertNoPathTraversal(path, name) {
  if (isAbsolute(path) || path.split('/').includes('..')) {
    throw new Error(`${name} must be relative to --source-dir and must not contain '..'`);
  }
}

function codebuildEnv(name, value) {
  return { name, value: String(value), type: 'PLAINTEXT' };
}

function collectSourceGit(sourceDir) {
  const status = run('git', ['status', '--short'], { cwd: sourceDir });
  const head = run('git', ['rev-parse', 'HEAD'], { cwd: sourceDir });
  return {
    statusCode: status.status,
    status: status.stdout.trim(),
    head: head.status === 0 ? head.stdout.trim() : null,
  };
}

function createSourceZip(sourceDir, tmpRoot) {
  const list = run('git', ['ls-files'], { cwd: sourceDir });
  if (list.status !== 0) {
    throw new Error(`git ls-files failed: ${list.stderr || list.stdout}`);
  }

  const files = list.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (files.length === 0) throw new Error('No tracked source files found to package');

  const zipPath = join(tmpRoot, 'source.zip');
  const zip = run('zip', ['-q', zipPath, '-@'], {
    cwd: sourceDir,
    input: `${files.join('\n')}\n`,
  });
  if (zip.status !== 0) {
    throw new Error(`zip failed: ${zip.stderr || zip.stdout}`);
  }

  return { zipPath, fileCount: files.length };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(usage());
    return 0;
  }

  const sourceDir = resolveFromRoot(required(args.sourceDir, '--source-dir'));
  const dockerfile = required(args.dockerfile, '--dockerfile');
  const repository = required(args.repository, '--repository');
  const tag = required(args.tag, '--tag');
  const keyPrefix = args.keyPrefix ?? `codebuild-source/${repository}`;

  if (!existsSync(sourceDir)) throw new Error(`Source directory not found: ${sourceDir}`);
  if (!existsSync(BUILDSPEC_PATH)) throw new Error(`Missing ${BUILDSPEC_PATH}`);
  assertSafeRepository(repository);
  assertNoPathTraversal(dockerfile, '--dockerfile');
  assertNoPathTraversal(args.context, '--context');

  const sourceGit = collectSourceGit(sourceDir);
  const sourceDirty = sourceGit.status.length > 0;
  if (args.execute && sourceDirty && !args.allowDirty) {
    throw new Error('Source checkout is dirty; commit/stash changes or pass --allow-dirty');
  }

  const buildspec = readFileSync(BUILDSPEC_PATH, 'utf8');
  const generatedAt = new Date().toISOString();
  const safeTag = tag.replace(/[^A-Za-z0-9_.-]/g, '-');
  const s3Key = `${keyPrefix.replace(/\/+$/, '')}/${safeTag}-${Date.now()}.zip`;
  const s3Uri = `s3://${args.bucket}/${s3Key}`;
  const sourceLocation = `${args.bucket}/${s3Key}`;

  const environmentVariables = [
    codebuildEnv('AWS_REGION', args.region),
    codebuildEnv('ENVIRONMENT', args.environment),
    codebuildEnv('ECR_REGISTRY', args.registry),
    codebuildEnv('ECR_REPOSITORY', repository),
    codebuildEnv('IMAGE_TAG', tag),
    codebuildEnv('DOCKERFILE', dockerfile),
    codebuildEnv('CONTEXT', args.context),
    codebuildEnv('GITHUB_ACTIONS_CRITICAL_PATH', 'false'),
  ];

  const startBuildArgs = [
    'codebuild',
    'start-build',
    '--region',
    args.region,
    '--project-name',
    args.projectName,
    '--source-type-override',
    'S3',
    '--source-location-override',
    sourceLocation,
    '--buildspec-override',
    buildspec,
    '--privileged-mode-override',
    '--compute-type-override',
    args.computeType,
    '--environment-variables-override',
    JSON.stringify(environmentVariables),
  ];

  const witness = {
    $schema: 'gtcx://fabric-os/codebuild-image-build-start/v1',
    repo: 'fabric-os',
    generatedAt,
    dryRun: !args.execute,
    authorityClass: 'R',
    githubActionsCriticalPath: false,
    environment: args.environment,
    projectName: args.projectName,
    region: args.region,
    sourceDir,
    sourceGit,
    sourceDirty,
    dockerfile,
    context: args.context,
    image: {
      registry: args.registry,
      repository,
      tag,
      uri: `${args.registry}/${repository}:${tag}`,
    },
    source: {
      bucket: args.bucket,
      key: s3Key,
      s3Uri,
      sourceLocation,
    },
    commands: {
      upload: ['aws', 's3', 'cp', '<source.zip>', s3Uri, '--region', args.region],
      startBuild: ['aws', ...startBuildArgs],
    },
    result: null,
  };

  let tmpRoot = null;
  if (args.execute) {
    tmpRoot = mkdtempSync(join(tmpdir(), 'gtcx-codebuild-image-'));
    try {
      const sourceZip = createSourceZip(sourceDir, tmpRoot);
      witness.source.fileCount = sourceZip.fileCount;

      const upload = run('aws', ['s3', 'cp', sourceZip.zipPath, s3Uri, '--region', args.region]);
      witness.result = {
        upload: {
          status: upload.status,
          signal: upload.signal,
          stdout: upload.stdout,
          stderr: upload.stderr,
        },
      };
      if (upload.status !== 0) {
        if (args.write) writeWitness(witness);
        console.log(JSON.stringify(witness, null, 2));
        return upload.status ?? 1;
      }

      const start = run('aws', startBuildArgs);
      witness.result.startBuild = {
        status: start.status,
        signal: start.signal,
        stdout: start.stdout,
        stderr: start.stderr,
      };
      if (start.status === 0 && start.stdout.trim().startsWith('{')) {
        const parsed = JSON.parse(start.stdout);
        witness.result.buildId = parsed.build?.id ?? null;
        witness.result.buildArn = parsed.build?.arn ?? null;
      }
    } finally {
      if (tmpRoot) rmSync(tmpRoot, { recursive: true, force: true });
    }
  }

  if (args.write) writeWitness(witness);

  if (args.json || args.write) {
    console.log(JSON.stringify(witness, null, 2));
  } else {
    console.log(`CodeBuild image ${args.execute ? 'start' : 'dry-run'} prepared`);
    console.log(`project: ${args.projectName}`);
    console.log(`image: ${witness.image.uri}`);
    console.log(`source: ${s3Uri}`);
  }

  const failed = witness.result?.upload?.status !== 0 || witness.result?.startBuild?.status !== 0;
  if (args.execute && failed) return witness.result?.startBuild?.status ?? witness.result?.upload?.status ?? 1;
  return 0;
}

function writeWitness(witness) {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(witness, null, 2) + '\n');
}

try {
  process.exit(main());
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
