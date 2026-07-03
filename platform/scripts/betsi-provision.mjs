#!/usr/bin/env node
/**
 * betsi:provision — scaffold a repo's BETSI contract at a target stage.
 * Writes machine/spec/betsi-contract.pin.json (if absent) seeded from the
 * framework SoR, plus a docs/governance/betsi/README.md pointer. Does NOT
 * fabricate evidence — it seeds artifact SLOTS the repo must then fill (or
 * cross-reference to the fabric-os corpus per Protocol 24). Run betsi:check
 * after to see the honest gap list.
 *
 * Usage: node betsi-provision.mjs --repo-root <dir> --repo <name> --stage S1
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const FRAMEWORK = join(HERE, '../../machine/spec/betsi-framework.json');

function arg(name, dflt) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : dflt;
}

const repoRoot = arg('--repo-root');
const repo = arg('--repo');
const stage = arg('--stage', 'S1');
if (!repoRoot || !repo) {
  console.error('usage: betsi-provision.mjs --repo-root <dir> --repo <name> --stage S1');
  process.exit(1);
}

const framework = JSON.parse(readFileSync(FRAMEWORK, 'utf8'));
const pinPath = join(repoRoot, 'machine/spec/betsi-contract.pin.json');

if (existsSync(pinPath)) {
  console.log(`betsi:provision — ${repo} already pinned (${pinPath}); leaving intact. Edit it to fill evidence, then run betsi:check.`);
} else {
  const domains = {};
  for (const d of framework.domains) {
    domains[d.id] = {
      stage,
      artifacts: d.families.map((f) => ({ family: f.id, path: `EVIDENCE-SLOT: ${f.evidenceType}` })),
    };
  }
  const contract = {
    $schema: 'gtcx://fabric-os/betsi-contract/v1',
    repo,
    frameworkSoR: '../fabric-os/machine/spec/betsi-framework.json',
    targetStage: stage,
    updated: '2026-07-03',
    note: `Provisioned skeleton at ${stage}. Replace each EVIDENCE-SLOT with a real resolving path (own artifact or ../fabric-os/... cross-reference per Protocol 24). Unfilled slots FAIL betsi:check — by design.`,
    domains,
  };
  mkdirSync(dirname(pinPath), { recursive: true });
  writeFileSync(pinPath, `${JSON.stringify(contract, null, 2)}\n`);
  console.log(`betsi:provision — wrote ${pinPath} (skeleton at ${stage}; fill EVIDENCE-SLOTs, then betsi:check)`);
}

const readme = join(repoRoot, 'docs/governance/betsi/README.md');
if (!existsSync(readme)) {
  mkdirSync(dirname(readme), { recursive: true });
  writeFileSync(
    readme,
    `---\ntitle: 'BETSI — ${repo} audit-readiness'\nstatus: current\ndate: 2026-07-03\nowner: ${repo}\ndocument_type: runbook\ntier: operating\ntags: [betsi, governance, audit-readiness]\nreview_cycle: quarterly\n---\n\n# BETSI — ${repo}\n\nFramework SoR: \`../fabric-os/machine/spec/betsi-framework.json\`. Contract: \`machine/spec/betsi-contract.pin.json\`. Gate: \`betsi:check\`.\n\nStage target: **${stage}**. Run \`node ../fabric-os/platform/scripts/checks/betsi-check.mjs --repo-root . --write\` for the honest per-domain gap list (witness: \`audit/evidence/betsi-latest.json\`).\n\nDesign-adequacy (S1/Type I) never implies operating-effectiveness (S2/Type II) or attestation (S3). See fabric-os \`docs/governance/betsi/README.md\`.\n`
  );
  console.log(`betsi:provision — wrote ${readme}`);
}
