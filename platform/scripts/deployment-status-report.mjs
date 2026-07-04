#!/usr/bin/env node
/**
 * Emits the canonical ecosystem deployment URL/status report.
 *
 * This report is intentionally URL-focused. The deployment fleet matrix scores
 * contract coverage; this command answers the operator question:
 * "Which links should I actually open?"
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const MATRIX_REL = 'machine/spec/deployment-fleet-matrix.json';
const JSON_OUT_REL = 'audit/evidence/deployment-status-report-latest.json';
const MD_OUT_REL = 'audit/reports/deployment-status-report-latest.md';

const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');
const SKIP_LIVE = process.argv.includes('--skip-live');

const canonicalSurfaces = {
  'fabric-os': [
    {
      environment: 'staging',
      status: 'no-public-runtime',
      url: null,
      note: 'Fabric OS is the AWS/EKS/Terraform control plane, not an end-user web app.',
    },
  ],
  'bridge-os': [
    {
      environment: 'staging',
      status: 'health-probe',
      url: 'https://intelligence-staging.gtcx.trade/health',
      host: 'intelligence-staging.gtcx.trade',
      note: 'Intelligence bridge runtime surface.',
    },
  ],
  'canon-os': [{ environment: 'staging', status: 'no-public-runtime', url: null }],
  'baseline-os': [{ environment: 'staging', status: 'no-public-runtime', url: null }],
  'agile-os': [{ environment: 'staging', status: 'no-public-runtime', url: null }],
  'ecosystem-os': [{ environment: 'staging', status: 'no-public-runtime', url: null }],
  'gtcx-os': [
    {
      environment: 'staging',
      status: 'live-ingress',
      url: 'https://sovereign-staging.gtcx.trade/api/health',
      host: 'sovereign-staging.gtcx.trade',
      note: 'Sovereign staging API health surface.',
    },
  ],
  'markets-os': [
    {
      environment: 'staging',
      status: 'health-probe',
      url: 'https://api.staging.gtcx.trade/api/health',
      host: 'api.staging.gtcx.trade',
      note: 'Markets AGX staging API public surface; shared ingress ownership follows pilot-staging-smoke.',
    },
    {
      environment: 'staging',
      status: 'ingress-live-cloudflare-zone-blocked',
      url: 'https://markets-staging.gtcx.markets',
      host: 'markets-staging.gtcx.markets',
      namespace: 'gtcx-staging',
      workload: 'markets-brokerage-protocol-trace',
      note: 'Dedicated markets-os ingress is applied and origin TLS validates against the *.gtcx.markets ACM certificate. Public Cloudflare traffic still returns 525 because the available staging DNS token only has gtcx.trade zone access, not gtcx.markets.',
    },
  ],
  'terra-os': [
    {
      environment: 'staging',
      status: 'live-ingress',
      url: 'https://terraos-staging.gtcx.trade',
      host: 'terraos-staging.gtcx.trade',
    },
    {
      environment: 'staging',
      status: 'live-ingress',
      url: 'https://terraos.staging.gtcx.trade',
      host: 'terraos.staging.gtcx.trade',
    },
  ],
  'sensei-os': [
    {
      environment: 'staging',
      status: 'no-live-ingress-found',
      url: null,
      note: 'No live ingress hostname is currently declared for sensei-os in gtcx-staging.',
    },
  ],
  'griot-ai': [
    {
      environment: 'staging',
      status: 'ingress-live-no-backend',
      url: 'https://griot-staging.gtcx.markets',
      host: 'griot-staging.gtcx.trade',
      alternateHost: 'griot-staging.gtcx.markets',
      note: 'Ingress exists for gtcx.trade and gtcx.markets and origin TLS validates against issued ACM certificates, but no griot-api Service/Endpoints are present in griot-ai-staging. Public gtcx.markets traffic also remains blocked by missing Cloudflare zone authority.',
    },
  ],
  'nyota-ai': [
    {
      environment: 'staging',
      status: 'no-live-ingress-found',
      url: null,
      note: 'No live ingress hostname is currently declared for nyota-ai in gtcx-staging.',
    },
  ],
  'veritas-ai': [{ environment: 'staging', status: 'static-artifact', url: null }],
  'venture-os': [
    {
      environment: 'staging',
      status: 'live-ingress',
      url: 'https://venture-staging.gtcx.trade',
      host: 'venture-staging.gtcx.trade',
    },
  ],
  'ledger-os': [{ environment: 'staging', status: 'profile-managed-runtime', url: null }],
  'ledger-ui': [{ environment: 'staging', status: 'static-artifact', url: null }],
  'inspection-os': [{ environment: 'staging', status: 'profile-managed-runtime', url: null }],
  'terminal-os': [
    {
      environment: 'staging',
      status: 'live-ingress',
      url: 'https://terminal-staging.gtcx.trade',
      host: 'terminal-staging.gtcx.trade',
    },
    {
      environment: 'staging',
      status: 'ingress-live-cloudflare-zone-blocked',
      url: 'https://terminal-staging.gtcx.markets',
      host: 'terminal-staging.gtcx.markets',
      note: 'Ingress is applied and origin TLS validates against the *.gtcx.markets ACM certificate. Public Cloudflare traffic still returns 525 because the available staging DNS token only has gtcx.trade zone access, not gtcx.markets.',
    },
  ],
  'exploration-os': [
    {
      environment: 'staging',
      status: 'health-probe',
      url: 'https://verify.explorationos.gtcx.trade/sir/',
      host: 'verify.explorationos.gtcx.trade',
      note: 'Verifier surface is tracked by fleet health, not by the staging EKS ingress list.',
    },
  ],
  'compliance-os': [
    {
      environment: 'staging',
      status: 'health-probe',
      url: 'https://compliance-gateway-staging.gtcx.trade/health',
      host: 'compliance-gateway-staging.gtcx.trade',
      note: 'Public compliance gateway. App-specific ComplianceOS services are deployed but do not currently expose a compliance-os-staging public hostname.',
    },
  ],
};

const invalidAliases = [
  {
    alias: 'https://venture-os-staging.gtcx.trade',
    replacement: 'https://venture-staging.gtcx.trade',
    reason:
      'Not present in live ingress and not covered by the shared staging ALB ACM certificate.',
  },
  {
    alias: 'https://compliance-os-staging.gtcx.trade',
    replacement: 'https://compliance-gateway-staging.gtcx.trade/health',
    reason:
      'Not present in live ingress and not covered by the shared staging ALB ACM certificate.',
  },
  {
    alias: 'https://terra-os-staging.gtcx.trade',
    replacement: 'https://terraos-staging.gtcx.trade',
    reason: 'Canonical live hostname omits the hyphen after terra.',
  },
  {
    alias: 'https://markets-staging.gtcx.trade',
    replacement: 'https://api.staging.gtcx.trade/api/health',
    reason:
      'Cloudflare resolves this alias, but the shared staging ALB does not present a matching origin certificate or ingress rule for it.',
  },
  {
    alias: 'https://markets.staging.gtcx.trade',
    replacement: 'https://api.staging.gtcx.trade/api/health',
    reason:
      'This name matches the wildcard staging certificate pattern but has no live DNS or ingress rule.',
  },
];

const preferredDomainRouting = [
  {
    lane: 'terminal-os',
    preferredStaging: 'https://terminal-staging.gtcx.markets',
    preferredProduction: 'https://terminal.gtcx.markets',
    currentLive: 'https://terminal-staging.gtcx.trade',
    readiness:
      'ACM wildcard for *.gtcx.markets is issued and live ingress is applied. Public Cloudflare traffic still returns 525 until a token with gtcx.markets zone read/edit access updates or verifies the record.',
  },
  {
    lane: 'markets-os',
    preferredStaging: 'https://markets-staging.gtcx.markets',
    preferredProduction: 'https://markets.gtcx.markets',
    currentLive: 'https://api.staging.gtcx.trade/api/health',
    readiness:
      'ACM wildcard for *.gtcx.markets is issued and live ingress is applied. Use current shared API health until Cloudflare gtcx.markets zone authority is available and 525 clears.',
  },
  {
    lane: 'griot-ai',
    preferredStaging: 'https://griot-staging.gtcx.markets',
    preferredProduction: 'https://griot.gtcx.markets',
    currentLive: null,
    readiness:
      'ACM wildcard for *.gtcx.markets is issued and live ingress is applied. Backend Service/Endpoints are missing, and Cloudflare gtcx.markets zone authority is not available to the current token.',
  },
  {
    lane: 'tradebook',
    preferredStaging: 'https://staging.tradebook.africa',
    preferredProduction: 'https://tradebook.africa',
    currentLive: null,
    readiness: 'Brand domain candidate; requires DNS, ACM, and ingress/app binding.',
  },
  {
    lane: 'geotag',
    preferredStaging: 'https://staging.geotag.africa',
    preferredProduction: 'https://geotag.africa',
    currentLive: null,
    readiness: 'Brand domain candidate; requires DNS, ACM, and ingress/app binding.',
  },
  {
    lane: 'tradepass',
    preferredStaging: 'https://staging.tradepass.africa',
    preferredProduction: 'https://tradepass.africa',
    currentLive: null,
    readiness: 'Brand domain candidate; requires DNS, ACM, and ingress/app binding.',
  },
  {
    lane: 'offtake',
    preferredStaging: 'https://staging.offtake.africa',
    preferredProduction: 'https://offtake.africa',
    currentLive: null,
    readiness: 'Brand domain candidate; requires DNS, ACM, and ingress/app binding.',
  },
  {
    lane: 'gtcx-africa',
    preferredStaging: 'https://staging.gtcx.africa',
    preferredProduction: 'https://gtcx.africa',
    currentLive: null,
    readiness:
      'Institutional umbrella candidate; repo evidence references fabric.gtcx.africa and api.gtcx.africa, but no af-south-1 ACM certificate was found in this session.',
  },
];

function readJson(rel) {
  return JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
}

function runJson(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) {
    return {
      ok: false,
      command: [command, ...args].join(' '),
      status: result.status,
      stderr: result.stderr.trim(),
    };
  }
  return {
    ok: true,
    command: [command, ...args].join(' '),
    json: JSON.parse(result.stdout),
  };
}

function collectLiveIngress() {
  if (SKIP_LIVE) {
    const hosts = Object.values(canonicalSurfaces)
      .flat()
      .map((surface) => surface.host)
      .filter(Boolean)
      .sort();
    return {
      ok: true,
      command: 'skipped: --skip-live',
      skipped: true,
      hosts,
      entries: [],
    };
  }

  const result = runJson('kubectl', ['get', 'ingress', '-A', '-o', 'json']);
  if (!result.ok) return result;

  const hosts = new Set();
  const entries = [];
  for (const item of result.json.items ?? []) {
    const itemHosts = (item.spec?.rules ?? []).map((rule) => rule.host).filter(Boolean);
    for (const host of itemHosts) hosts.add(host);
    entries.push({
      namespace: item.metadata?.namespace,
      name: item.metadata?.name,
      hosts: itemHosts,
      address: (item.status?.loadBalancer?.ingress ?? [])
        .map((ingress) => ingress.hostname ?? ingress.ip)
        .filter(Boolean),
    });
  }
  return { ok: true, command: result.command, hosts: [...hosts].sort(), entries };
}

function collectLiveDeployments() {
  if (SKIP_LIVE) {
    return {
      ok: true,
      command: 'skipped: --skip-live',
      skipped: true,
      entries: [],
    };
  }

  const result = runJson('kubectl', ['get', 'deploy', '-A', '-o', 'json']);
  if (!result.ok) return result;

  return {
    ok: true,
    command: result.command,
    entries: (result.json.items ?? []).map((item) => ({
      namespace: item.metadata?.namespace,
      name: item.metadata?.name,
      readyReplicas: item.status?.readyReplicas ?? 0,
      desiredReplicas: item.spec?.replicas ?? 0,
      images: (item.spec?.template?.spec?.containers ?? []).map((container) => container.image),
    })),
  };
}

function annotateSurface(surface, liveIngress, liveDeployments) {
  const annotated = { ...surface };
  if (surface.host && liveIngress.ok) {
    const hostsToCheck = [surface.host, surface.alternateHost].filter(Boolean);
    annotated.liveIngressPresent = hostsToCheck.some((host) => liveIngress.hosts.includes(host));
    if (surface.status === 'live-ingress' && !annotated.liveIngressPresent) {
      annotated.status = 'configured-canonical-not-in-live-ingress';
    }
  }
  if (surface.workload && liveDeployments.ok) {
    annotated.liveDeployment = liveDeployments.entries.find(
      (entry) => entry.namespace === surface.namespace && entry.name === surface.workload
    );
  }
  return annotated;
}

function buildReport() {
  const matrix = readJson(MATRIX_REL);
  const liveIngress = collectLiveIngress();
  const liveDeployments = collectLiveDeployments();
  const repos = matrix.repos.map((entry) => ({
    repo: entry.repo,
    role: entry.role,
    owner: entry.owner,
    surfaces: (
      canonicalSurfaces[entry.repo] ?? [
        {
          environment: 'staging',
          status: 'unknown',
          url: null,
          note: 'No canonical URL mapping exists in deployment-status-report.mjs.',
        },
      ]
    ).map((surface) => annotateSurface(surface, liveIngress, liveDeployments)),
  }));
  const surfaces = repos.flatMap((repo) =>
    repo.surfaces.map((surface) => ({ repo: repo.repo, role: repo.role, ...surface }))
  );
  const statusCounts = surfaces.reduce((counts, surface) => {
    counts[surface.status] = (counts[surface.status] ?? 0) + 1;
    return counts;
  }, {});
  const publicUrlRepos = repos
    .filter((repo) => repo.surfaces.some((surface) => Boolean(surface.url)))
    .map((repo) => repo.repo)
    .sort();
  const deployedNoPublicHostRepos = repos
    .filter((repo) => repo.surfaces.some((surface) => surface.status === 'deployed-no-public-host'))
    .map((repo) => repo.repo)
    .sort();
  const noLiveIngressRepos = repos
    .filter((repo) => repo.surfaces.some((surface) => surface.status === 'no-live-ingress-found'))
    .map((repo) => repo.repo)
    .sort();
  const ingressNoBackendRepos = repos
    .filter((repo) =>
      repo.surfaces.some((surface) =>
        ['ingress-no-backend', 'ingress-live-no-backend'].includes(surface.status)
      )
    )
    .map((repo) => repo.repo)
    .sort();
  const cloudflareZoneBlockedRepos = repos
    .filter((repo) =>
      repo.surfaces.some((surface) => surface.status === 'ingress-live-cloudflare-zone-blocked')
    )
    .map((repo) => repo.repo)
    .sort();

  return {
    schema: 'gtcx://fabric-os/deployment-status-report/v1',
    generatedAt: new Date().toISOString(),
    repo: 'fabric-os',
    source: {
      matrix: MATRIX_REL,
      liveIngress: liveIngress.ok
        ? { ok: true, command: liveIngress.command, hostCount: liveIngress.hosts.length }
        : liveIngress,
      liveDeployments: liveDeployments.ok
        ? {
            ok: true,
            command: liveDeployments.command,
            deploymentCount: liveDeployments.entries.length,
          }
        : liveDeployments,
    },
    summary: {
      totalRepos: repos.length,
      totalSurfaces: surfaces.length,
      publicUrlRepos: publicUrlRepos.length,
      publicUrlRepoNames: publicUrlRepos,
      publicUrlSurfaces: surfaces.filter((surface) => Boolean(surface.url)).length,
      deployedNoPublicHostRepos,
      noLiveIngressRepos,
      ingressNoBackendRepos,
      cloudflareZoneBlockedRepos,
      statusCounts,
    },
    invalidAliases,
    preferredDomainRouting,
    repos,
  };
}

function renderMarkdown(report) {
  const lines = [];
  lines.push('---');
  lines.push('status: active');
  lines.push(`date: ${report.generatedAt.slice(0, 10)}`);
  lines.push('owner: fabric-os');
  lines.push('---');
  lines.push('');
  lines.push('# Deployment status report');
  lines.push('');
  lines.push(`Generated: ${report.generatedAt}`);
  lines.push('');
  lines.push('## Coverage summary');
  lines.push('');
  lines.push('| Metric | Value |');
  lines.push('| --- | --- |');
  lines.push(`| Repos tracked | ${report.summary.totalRepos} |`);
  lines.push(`| Surfaces tracked | ${report.summary.totalSurfaces} |`);
  lines.push(
    `| Repos with public URL | ${report.summary.publicUrlRepos}/${report.summary.totalRepos} (${report.summary.publicUrlRepoNames.join(', ')}) |`
  );
  lines.push(
    `| Public URL surfaces | ${report.summary.publicUrlSurfaces}/${report.summary.totalSurfaces} |`
  );
  lines.push(
    `| Deployed with no public host | ${
      report.summary.deployedNoPublicHostRepos.length
        ? report.summary.deployedNoPublicHostRepos.join(', ')
        : 'none'
    } |`
  );
  lines.push(
    `| No live ingress found | ${
      report.summary.noLiveIngressRepos.length
        ? report.summary.noLiveIngressRepos.join(', ')
        : 'none'
    } |`
  );
  lines.push(
    `| Ingress with no backend | ${
      report.summary.ingressNoBackendRepos.length
        ? report.summary.ingressNoBackendRepos.join(', ')
        : 'none'
    } |`
  );
  lines.push(
    `| Cloudflare zone authority blocked | ${
      report.summary.cloudflareZoneBlockedRepos.length
        ? report.summary.cloudflareZoneBlockedRepos.join(', ')
        : 'none'
    } |`
  );
  lines.push('');
  lines.push('## Preferred domain routing');
  lines.push('');
  lines.push(
    'These are target domains, not necessarily live links. Keep using the links in the next section until DNS, ACM, and Ingress evidence is green.'
  );
  lines.push('');
  lines.push('| Lane | Preferred staging | Preferred production | Current live | Readiness |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const route of report.preferredDomainRouting) {
    lines.push(
      `| ${route.lane} | ${route.preferredStaging} | ${route.preferredProduction} | ${route.currentLive ?? '—'} | ${route.readiness} |`
    );
  }
  lines.push('');
  lines.push('## Correct public links');
  lines.push('');
  lines.push('| Repo | Role | Status | URL | Notes |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const repo of report.repos) {
    for (const surface of repo.surfaces) {
      const url = surface.url ? `[${surface.url}](${surface.url})` : '—';
      const notes =
        surface.note ??
        (surface.liveIngressPresent === false ? 'Not present in live ingress.' : '');
      lines.push(`| ${repo.repo} | ${repo.role} | ${surface.status} | ${url} | ${notes} |`);
    }
  }
  lines.push('');
  lines.push('## Invalid aliases');
  lines.push('');
  lines.push('| Do not use | Use instead | Reason |');
  lines.push('| --- | --- | --- |');
  for (const alias of report.invalidAliases) {
    lines.push(`| ${alias.alias} | ${alias.replacement} | ${alias.reason} |`);
  }
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function printReport(report) {
  console.log('=== Ecosystem deployment status report ===');
  console.log(`generated: ${report.generatedAt}`);
  console.log('');
  for (const repo of report.repos) {
    const urls = repo.surfaces.map((surface) => surface.url ?? surface.status).join(', ');
    console.log(`${repo.repo.padEnd(16)} ${repo.role.padEnd(24)} ${urls}`);
  }
  console.log('');
  console.log('invalid aliases:');
  for (const alias of report.invalidAliases) {
    console.log(`- ${alias.alias} -> ${alias.replacement}`);
  }
  if (WRITE) {
    console.log('');
    console.log(`witness: ${JSON_OUT_REL}`);
    console.log(`report:  ${MD_OUT_REL}`);
  }
}

const report = buildReport();

if (WRITE) {
  for (const rel of [JSON_OUT_REL, MD_OUT_REL]) {
    const abs = join(ROOT, rel);
    if (!existsSync(dirname(abs))) mkdirSync(dirname(abs), { recursive: true });
  }
  writeFileSync(join(ROOT, JSON_OUT_REL), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(join(ROOT, MD_OUT_REL), renderMarkdown(report));
}

if (JSON_OUT) {
  console.log(JSON.stringify(report, null, 2));
} else {
  printReport(report);
}
