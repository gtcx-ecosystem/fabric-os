import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const cwd = new URL('../../..', import.meta.url);

function readRepoFile(path) {
  return readFileSync(new URL(path, cwd), 'utf8');
}

function runNode(script, args = []) {
  return spawnSync('node', [script, ...args], {
    cwd,
    encoding: 'utf8',
  });
}

function parseJson(stdout) {
  assert.ok(stdout.trim().startsWith('{'), stdout);
  return JSON.parse(stdout);
}

describe('deployment ops CLI guardrails', () => {
  it('codebuild deploy runner emits a dry-run plan witness', () => {
    const result = runNode('platform/scripts/codebuild-deploy-runner.mjs', [
      '--environment=staging',
      '--mode=plan',
      '--json',
    ]);

    assert.equal(result.status, 0, result.stderr);
    const witness = parseJson(result.stdout);
    assert.equal(witness.dryRun, true);
    assert.equal(witness.authorityClass, 'R');
    assert.equal(witness.githubActionsCriticalPath, false);
    assert.equal(witness.environment, 'staging');
    assert.equal(witness.mode, 'plan');
    assert.ok(witness.commands.some((command) => command.step === 'deploy-identity-check'));
    assert.ok(witness.commands.some((command) => command.step === 'terraform-static-cost-check'));
    assert.ok(witness.commands.some((command) => command.step === 'codebuild-module-init'));
    assert.ok(witness.commands.some((command) => command.step === 'codebuild-module-test'));
    assert.ok(witness.commands.some((command) => command.step === 'terraform-plan'));
    assert.ok(witness.commands.some((command) => command.step === 'terraform-plan-show'));
    assert.ok(witness.commands.some((command) => command.step === 'terraform-plan-summary'));
    assert.ok(witness.commands.every((command) => command.skipped === true));
  });

  it('codebuild deploy runner rejects terraform apply without Class A reference', () => {
    const result = runNode('platform/scripts/codebuild-deploy-runner.mjs', [
      '--environment=staging',
      '--mode=terraform-apply',
      '--json',
    ]);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Class A reference required/);
  });

  it('codebuild start wrapper emits a dry-run start-build payload', () => {
    const result = runNode('platform/scripts/codebuild-deploy-start.mjs', [
      '--environment=staging',
      '--mode=plan',
      '--json',
    ]);

    assert.equal(result.status, 0, result.stderr);
    const witness = parseJson(result.stdout);
    assert.equal(witness.dryRun, true);
    assert.equal(witness.authorityClass, 'R');
    assert.equal(witness.projectName, 'gtcx-staging-deploy-executor');
    assert.deepEqual(witness.command.slice(0, 3), ['aws', 'codebuild', 'start-build']);
    assert.ok(
      witness.payload.environmentVariablesOverride.some(
        (item) => item.name === 'GITHUB_ACTIONS_CRITICAL_PATH' && item.value === 'false'
      )
    );
    assert.ok(
      witness.payload.environmentVariablesOverride.some(
        (item) =>
          item.name === 'DEPLOY_IDENTITY_ROLE_PATTERN' &&
          item.value === '^gtcx-(staging|production)-(deploy-executor|shared-deploy)$'
      )
    );
  });

  it('deploy identity check accepts scoped deploy executor role fixtures', () => {
    const result = runNode('platform/scripts/deploy-identity-check.mjs', [
      '--fixture-arn=arn:aws:sts::123456789012:assumed-role/gtcx-staging-deploy-executor/session',
      '--json',
    ]);

    assert.equal(result.status, 0, result.stderr);
    const witness = parseJson(result.stdout);
    assert.equal(witness.ok, true);
    assert.equal(witness.identity.roleName, 'gtcx-staging-deploy-executor');
  });

  it('deploy identity check rejects retired standalone deploy role fixtures', () => {
    const result = runNode('platform/scripts/deploy-identity-check.mjs', [
      '--fixture-arn=arn:aws:sts::123456789012:assumed-role/gtcx-deploy/session',
      '--json',
    ]);

    assert.notEqual(result.status, 0);
    const witness = parseJson(result.stdout);
    assert.equal(witness.ok, false);
    assert.equal(witness.identity.roleName, 'gtcx-deploy');
    assert.match(witness.identity.reason, /does not match deploy role pattern/);
  });

  it('deploy identity check rejects account root fixtures', () => {
    const result = runNode('platform/scripts/deploy-identity-check.mjs', [
      '--fixture-arn=arn:aws:iam::123456789012:root',
      '--json',
    ]);

    assert.notEqual(result.status, 0);
    const witness = parseJson(result.stdout);
    assert.equal(witness.ok, false);
    assert.equal(witness.identity.isRoot, true);
    assert.match(witness.identity.reason, /root is forbidden/);
  });

  it('codebuild start wrapper supports Secrets Manager environment overrides', () => {
    const result = runNode('platform/scripts/codebuild-deploy-start.mjs', [
      '--environment=staging',
      '--mode=plan',
      '--secret-env=CLOUDFLARE_API_TOKEN=gtcx/staging/cloudflare-dns-api-token',
      '--json',
    ]);

    assert.equal(result.status, 0, result.stderr);
    const witness = parseJson(result.stdout);
    assert.ok(
      witness.payload.environmentVariablesOverride.some(
        (item) =>
          item.name === 'CLOUDFLARE_API_TOKEN' &&
          item.value === 'gtcx/staging/cloudflare-dns-api-token' &&
          item.type === 'SECRETS_MANAGER'
      )
    );
  });

  it('codebuild start wrapper injects the canonical Infracost secret ref', () => {
    const result = runNode('platform/scripts/codebuild-deploy-start.mjs', [
      '--environment=staging',
      '--mode=plan',
      '--include-infracost-secret',
      '--json',
    ]);

    assert.equal(result.status, 0, result.stderr);
    const witness = parseJson(result.stdout);
    assert.ok(
      witness.payload.environmentVariablesOverride.some(
        (item) =>
          item.name === 'INFRACOST_API_KEY' &&
          item.value === 'gtcx/staging/infracost-api-key' &&
          item.type === 'SECRETS_MANAGER'
      )
    );
  });

  it('codebuild start wrapper rejects non-gtcx secret references', () => {
    const result = runNode('platform/scripts/codebuild-deploy-start.mjs', [
      '--environment=staging',
      '--mode=plan',
      '--secret-env=INFRACOST_API_KEY=third-party/plain-ref',
      '--json',
    ]);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /gtcx\/\*/);
  });

  it('codebuild start wrapper rejects sensitive plaintext environment overrides', () => {
    const result = runNode('platform/scripts/codebuild-deploy-start.mjs', [
      '--environment=staging',
      '--mode=plan',
      '--env=CLOUDFLARE_API_TOKEN=not-a-real-token',
      '--json',
    ]);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Use --secret-env/);
  });

  it('codebuild start wrapper rejects terraform apply without Class A reference', () => {
    const result = runNode('platform/scripts/codebuild-deploy-start.mjs', [
      '--environment=staging',
      '--mode=terraform-apply',
      '--json',
    ]);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Class A reference required/);
  });

  it('aws cost optimization export emits dry-run commands without AWS calls', () => {
    const result = runNode('platform/scripts/cost/aws-cost-optimization-export.mjs', [
      '--region=af-south-1',
      '--hub-region=us-east-1',
      '--json',
    ]);

    assert.equal(result.status, 0, result.stderr);
    const witness = parseJson(result.stdout);
    assert.equal(witness.dryRun, true);
    assert.equal(witness.ok, true);
    assert.ok(
      witness.commands.some((command) => command.id === 'cost-optimization-hub-recommendations')
    );
    assert.ok(witness.commands.some((command) => command.id === 'compute-optimizer-ec2'));
    assert.ok(witness.commands.every((command) => command.skipped === true));
  });

  it('staging manifests preserve live selectors and restricted pod security', () => {
    const baseKustomization = readRepoFile('deploy/kubernetes/base/kustomization.yaml');
    const stagingKustomization = readRepoFile(
      'deploy/kubernetes/overlays/staging/kustomization.yaml'
    );
    const anomalyDetector = readRepoFile('deploy/kubernetes/base/services/anomaly-detector.yaml');
    const marketsIngress = readRepoFile('deploy/kubernetes/overlays/staging/markets-ingress.yaml');
    const terminalIngress = readRepoFile(
      'deploy/kubernetes/overlays/staging/terminal-os/ingress.yaml'
    );
    const griotIngress = readRepoFile('deploy/kubernetes/overlays/staging/griot-ai/ingress.yaml');

    assert.match(baseKustomization, /includeSelectors:\s+true/);
    assert.match(
      stagingKustomization,
      /name:\s+sovereign[\s\S]*\/spec\/selector\/matchLabels\/app\.kubernetes\.io~1managed-by/
    );
    assert.match(stagingKustomization, /markets-ingress\.yaml/);
    assert.match(marketsIngress, /host:\s+markets-staging\.gtcx\.markets/);
    assert.match(marketsIngress, /healthcheck-path:\s+\/health\/ready/);
    assert.match(terminalIngress, /host:\s+terminal-staging\.gtcx\.markets/);
    assert.match(griotIngress, /host:\s+griot-staging\.gtcx\.markets/);
    for (const ingress of [marketsIngress, terminalIngress, griotIngress]) {
      assert.match(ingress, /certificate\/94eae500-611f-4d69-9ef6-06689daf9afe/);
    }
    assert.match(anomalyDetector, /seccompProfile:\s*\n\s+type:\s+RuntimeDefault/);
  });

  it('codebuild pins the repository runtime and package manager', () => {
    const buildspec = readRepoFile('deploy/codebuild/deploy-buildspec.yml');
    const packageJson = JSON.parse(readRepoFile('package.json'));

    assert.match(buildspec, /runtime-versions:\s*\n\s+nodejs:\s+22/);
    assert.match(
      buildspec,
      new RegExp(
        `corepack prepare ${packageJson.packageManager.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} --activate`
      )
    );
    assert.match(buildspec, /TFLINT_VERSION:\s+0\.55\.1/);
    assert.match(buildspec, /TRIVY_VERSION:\s+0\.58\.2/);
    assert.match(buildspec, /INFRACOST_VERSION:\s+0\.10\.41/);
    assert.match(buildspec, /terraform-linters\/tflint/);
    assert.match(buildspec, /aquasecurity\/trivy/);
    assert.match(buildspec, /infracost\/infracost/);
    assert.match(buildspec, /audit\/evidence\/terraform-static-cost-check-latest\.json/);
    assert.match(buildspec, /audit\/evidence\/deploy-identity-check-latest\.json/);
  });

  it('codebuild image start wrapper emits dry-run AWS-native image payload', () => {
    const result = runNode('platform/scripts/codebuild-image-build-start.mjs', [
      '--source-dir=.',
      '--dockerfile=platform/tools/audit-flush/Dockerfile',
      '--repository=gtcx-audit-flush',
      '--tag=test',
      '--json',
    ]);

    assert.equal(result.status, 0, result.stderr);
    const witness = parseJson(result.stdout);
    assert.equal(witness.dryRun, true);
    assert.equal(witness.authorityClass, 'R');
    assert.equal(witness.githubActionsCriticalPath, false);
    assert.equal(witness.image.repository, 'gtcx-audit-flush');
    assert.equal(witness.image.tag, 'test');
    assert.equal(witness.source.bucket, 'gtcx-config-records-af-south-1');
    assert.deepEqual(witness.commands.startBuild.slice(0, 3), ['aws', 'codebuild', 'start-build']);
    assert.ok(witness.commands.startBuild.includes('--privileged-mode-override'));
    assert.ok(witness.commands.startBuild.includes('--source-type-override'));
  });

  it('deployment status report emits canonical public URLs and invalid alias replacements', () => {
    const result = runNode('platform/scripts/deployment-status-report.mjs', [
      '--json',
      '--skip-live',
    ]);

    assert.equal(result.status, 0, result.stderr);
    const report = parseJson(result.stdout);
    assert.equal(report.schema, 'gtcx://fabric-os/deployment-status-report/v1');
    assert.equal(report.source.liveIngress.command, 'skipped: --skip-live');
    assert.equal(report.summary.totalRepos, 20);
    assert.equal(report.summary.publicUrlRepos, 9);
    assert.deepEqual(report.summary.deployedNoPublicHostRepos, []);
    assert.deepEqual(report.summary.ingressNoBackendRepos, ['griot-ai']);
    assert.deepEqual(report.summary.noLiveIngressRepos, ['nyota-ai', 'sensei-os']);
    assert.deepEqual(report.summary.cloudflareZoneBlockedRepos, []);

    const markets = report.repos.find((repo) => repo.repo === 'markets-os');
    assert.equal(markets.surfaces[0].url, 'https://api.staging.gtcx.trade/api/health');
    assert.equal(markets.surfaces[1].url, 'https://markets-staging.gtcx.markets/health');
    assert.equal(markets.surfaces[1].status, 'health-probe');

    const griot = report.repos.find((repo) => repo.repo === 'griot-ai');
    assert.equal(griot.surfaces[0].status, 'ingress-live-no-backend');
    assert.equal(griot.surfaces[0].url, 'https://griot-staging.gtcx.markets');
    assert.ok(
      report.preferredDomainRouting.some(
        (route) =>
          route.lane === 'markets-os' &&
          route.preferredStaging === 'https://markets-staging.gtcx.markets'
      )
    );

    const venture = report.repos.find((repo) => repo.repo === 'venture-os');
    assert.equal(venture.surfaces[0].url, 'https://venture-staging.gtcx.trade');

    const compliance = report.repos.find((repo) => repo.repo === 'compliance-os');
    assert.equal(
      compliance.surfaces[0].url,
      'https://compliance-gateway-staging.gtcx.trade/health'
    );

    const canonicalUrls = report.repos.flatMap((repo) =>
      repo.surfaces.map((surface) => surface.url).filter(Boolean)
    );
    assert.ok(!canonicalUrls.includes('https://venture-os-staging.gtcx.trade'));
    assert.ok(!canonicalUrls.includes('https://compliance-os-staging.gtcx.trade'));
    assert.ok(!canonicalUrls.includes('https://terra-os-staging.gtcx.trade'));
    assert.ok(!canonicalUrls.includes('https://markets-staging.gtcx.trade'));
    assert.ok(!canonicalUrls.includes('https://markets.staging.gtcx.trade'));

    assert.ok(
      report.invalidAliases.some(
        (alias) =>
          alias.alias === 'https://venture-os-staging.gtcx.trade' &&
          alias.replacement === 'https://venture-staging.gtcx.trade'
      )
    );
    assert.ok(
      report.invalidAliases.some(
        (alias) =>
          alias.alias === 'https://compliance-os-staging.gtcx.trade' &&
          alias.replacement === 'https://compliance-gateway-staging.gtcx.trade/health'
      )
    );
    assert.ok(
      report.invalidAliases.some(
        (alias) =>
          alias.alias === 'https://markets-staging.gtcx.trade' &&
          alias.replacement === 'https://api.staging.gtcx.trade/api/health'
      )
    );
  });

  it('deploy identity check accepts production-scoped deploy roles', () => {
    const arns = [
      'arn:aws:sts::123456789012:assumed-role/gtcx-production-deploy-executor/session',
      'arn:aws:iam::123456789012:role/gtcx-production-shared-deploy',
    ];

    for (const arn of arns) {
      const result = runNode('platform/scripts/deploy-identity-check.mjs', [
        `--fixture-arn=${arn}`,
        '--json',
      ]);

      assert.equal(result.status, 0, `${arn}: ${result.stderr}`);
      const witness = parseJson(result.stdout);
      assert.equal(witness.ok, true, arn);
      assert.match(
        witness.identity.roleName ?? '',
        /^gtcx-production-(deploy-executor|shared-deploy)$/,
        arn
      );
    }
  });

  it('environment template keeps FIPS region-aware and threads db engine + cron', () => {
    const template = readRepoFile('deploy/terraform/environments/template/main.tf');

    // FIPS endpoint must stay region-aware (contains(...)), not a bare always-on true.
    assert.match(template, /use_fips_endpoint\s*=\s*contains\(\["us-east-1"/);
    assert.doesNotMatch(template, /use_fips_endpoint\s*=\s*true\b/);

    // PG engine default must remain 16.14 (regression guard vs retired 16.6).
    assert.match(template, /variable\s+"db_engine_version"[\s\S]*?default\s*=\s*"16\.14"/);

    // Engine version + pg_cron target must be threaded into the database module.
    assert.match(template, /engine_version\s*=\s*var\.db_engine_version/);
    assert.match(template, /cron_database_name\s*=\s*var\.db_cron_database_name/);
  });
});
