#!/usr/bin/env node
/**
 * Fleet rollout — auto-load the deployment strategy into every repo's agent surfaces.
 *
 * For each repo in the deployment fleet matrix, writes a concise
 * `.agent/deployment-strategy-pointer.md` (this repo's role + a link to the
 * fabric-os SoR — link-only per Protocol 24, no duplicated normative text),
 * registers it in the repo's agent-sync targets, and runs the repo's sync.
 *
 * DRY-RUN BY DEFAULT — reports what it would do and writes nothing.
 * Pass --apply to write partials, patch targets.json, and run each repo's sync.
 * Does NOT commit; per-repo commits are a separate, explicitly-authorized step.
 *
 * Flags: --apply (write + sync), --json, --repo <name> (limit to one repo).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const FLEET_ROOT = join(ROOT, '..');
const SPEC_REL = 'machine/spec/deployment-fleet-matrix.json';

const APPLY = process.argv.includes('--apply');
const JSON_OUT = process.argv.includes('--json');
// Safe-by-construction: --apply refuses a repo with a dirty working tree, because
// sibling repos carry pre-existing WIP and auto-staging pre-commit hooks that
// entangle unrelated work into the rollout commit (incident 2026-07-04). --force
// overrides for a caller that has verified the tree.
const FORCE = process.argv.includes('--force');
const repoIdx = process.argv.indexOf('--repo');
const ONLY_REPO = repoIdx !== -1 ? process.argv[repoIdx + 1] : null;

/** @returns {boolean} true when the repo's git working tree has no changes */
function isTreeClean(repoRoot) {
  const r = spawnSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' });
  if (r.status !== 0) return false; // not a git repo / git error → treat as unsafe
  return r.stdout.trim() === '';
}

const PARTIAL_REL = '.agent/deployment-strategy-pointer.md';
const PARTIAL_NAME = 'deployment-strategy-pointer.md';

function readJson(abs) {
  return JSON.parse(readFileSync(abs, 'utf8'));
}

const spec = readJson(join(ROOT, SPEC_REL));

function partialContent(entry, roleDef) {
  const manifests = entry.fabricManifests ?? [];
  const ownsManifests = manifests.length > 0;
  return `## Infrastructure & Deployment Strategy (always-loaded)

**This is not tribal knowledge. Never re-derive it — the strategy is spec'd, provisioned, and enforced by fabric-os.**

**This repo (\`${entry.repo}\`) — deployment role: \`${entry.role}\`.**
${roleDef?.description ?? ''}

**Ownership split:** Fabric OS owns fleet deployment **execution, evidence, and runtime Kubernetes manifests**. This repo owns **its source code, image/package production, and app-specific smoke/readiness**.${
    ownsManifests
      ? ` Fabric-owned manifests for this repo: ${manifests.map((m) => `\`${m}\``).join(', ')} (in fabric-os).`
      : ''
  }

**CI/CD posture (SoR owned by fabric-os):** GitHub is source-control only — production CI/deploy must **not** run in GitHub Actions. CI executor is AWS **CodeBuild in-VPC**; CD is **Argo CD in EKS** (immutable digests). Runtime cloud is AWS **\`af-south-1\`**. \`terraform-apply\` / \`argocd-production-sync\` / \`production-kubernetes-apply\` are **Class A**.

**SoR (authoritative — link, do not copy):**
- \`fabric-os/machine/spec/deployment-ops-contract.json\` — CI/CD execution doctrine.
- \`fabric-os/machine/spec/deployment-fleet-matrix.json\` — per-repo roles + manifests.
- This repo's econtract: \`operations/deployment-profile.json\` + \`operations/fabric-contract.json\`.

**Enforcement:** fabric-os gates fleet drift via \`deployment:fleet:surface-sync\` and \`deployment:fleet:matrix\`.
`;
}

function insertPartial(partials) {
  if (partials.includes(PARTIAL_NAME)) return { partials, changed: false };
  const next = [...partials];
  const anchor = next.indexOf('audit-pointer.md');
  const base = next.indexOf('base.md');
  const at = anchor !== -1 ? anchor + 1 : base !== -1 ? base + 1 : 0;
  next.splice(at, 0, PARTIAL_NAME);
  return { partials: next, changed: true };
}

function classify(repoRoot) {
  const hasAgentDir = existsSync(join(repoRoot, '.agent'));
  const hasTargets = existsSync(join(repoRoot, '.agent/targets.json'));
  const pkg = existsSync(join(repoRoot, 'package.json'))
    ? readJson(join(repoRoot, 'package.json'))
    : null;
  const hasSync = Boolean(pkg?.scripts?.['agent:sync']);
  if (hasAgentDir && hasTargets && hasSync) return 'full';
  if (hasAgentDir) return 'partial-only';
  return 'no-agent-infra';
}

// fabric-os owns a richer, hand-authored partial (full doctrine + contract
// version token that deployment:surface-sync:check asserts). Never regenerate it.
const SELF_OWNED = 'fabric-os';

const results = [];
for (const entry of spec.repos ?? []) {
  if (ONLY_REPO && entry.repo !== ONLY_REPO) continue;
  if (entry.repo === SELF_OWNED) {
    results.push({ repo: entry.repo, role: entry.role, tier: 'self', actions: ['skip: fabric-os owns its partial'] });
    continue;
  }
  const repoRoot = join(FLEET_ROOT, entry.repo);
  if (!existsSync(repoRoot)) {
    results.push({ repo: entry.repo, tier: 'absent', action: 'skip: checkout missing' });
    continue;
  }
  const tier = classify(repoRoot);
  // Safe-by-construction: never mutate a repo with uncommitted work under --apply.
  if (APPLY && !FORCE && !isTreeClean(repoRoot)) {
    results.push({
      repo: entry.repo,
      role: entry.role,
      tier: 'dirty-skip',
      actions: ['SKIP: working tree not clean — commit/stash WIP first, or pass --force'],
    });
    continue;
  }
  const already = existsSync(join(repoRoot, PARTIAL_REL));
  const roleDef = (spec.roles ?? {})[entry.role];
  const content = partialContent(entry, roleDef);
  const actions = [];

  // 1. Partial file (any tier with a .agent dir).
  if (tier !== 'no-agent-infra') {
    actions.push(already ? 'partial exists (overwrite)' : 'write partial');
    if (APPLY) writeFileSync(join(repoRoot, PARTIAL_REL), content);
  } else {
    actions.push('SKIP partial: no .agent dir — needs agent-sync bootstrap first');
  }

  // 2. Register in targets.json (full tier only).
  let targetsPatched = 0;
  if (tier === 'full') {
    const tPath = join(repoRoot, '.agent/targets.json');
    const targets = readJson(tPath);
    for (const t of targets.targets ?? []) {
      const { partials, changed } = insertPartial(t.partials ?? []);
      if (changed) {
        t.partials = partials;
        targetsPatched++;
      }
    }
    actions.push(targetsPatched ? `register in ${targetsPatched} targets` : 'targets already registered');
    if (APPLY && targetsPatched) writeFileSync(tPath, JSON.stringify(targets, null, 2) + '\n');
  } else if (tier === 'partial-only') {
    actions.push('SKIP targets: no targets.json — partial written but will not sync into surfaces');
  }

  // 3. Run the repo's agent-sync (full tier, apply only).
  if (tier === 'full' && APPLY) {
    const r = spawnSync('pnpm', ['agent:sync'], { cwd: repoRoot, encoding: 'utf8' });
    actions.push('agent:sync ' + (r.status === 0 ? 'ok' : 'FAILED(' + r.status + ')'));
  } else if (tier === 'full') {
    actions.push('would run agent:sync');
  }

  results.push({ repo: entry.repo, role: entry.role, tier, actions });
}

const summary = {
  $schema: 'gtcx://fabric-os/rollout-deployment-strategy/v1',
  mode: APPLY ? 'apply' : 'dry-run',
  full: results.filter((r) => r.tier === 'full').length,
  partialOnly: results.filter((r) => r.tier === 'partial-only').length,
  noInfra: results.filter((r) => r.tier === 'no-agent-infra').length,
  absent: results.filter((r) => r.tier === 'absent').length,
  dirtySkipped: results.filter((r) => r.tier === 'dirty-skip').length,
  results,
};

if (JSON_OUT) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`=== Rollout deployment strategy (${summary.mode}) ===\n`);
  for (const r of results) {
    console.log(`[${r.tier}] ${r.repo}${r.role ? ' (' + r.role + ')' : ''}`);
    for (const a of r.actions ?? [a]) console.log('    - ' + a);
  }
  console.log(
    `\nfull:${summary.full}  partial-only:${summary.partialOnly}  no-infra:${summary.noInfra}  absent:${summary.absent}  dirty-skipped:${summary.dirtySkipped}`,
  );
  if (!APPLY) console.log('\nDRY-RUN — nothing written. Re-run with --apply to write partials + sync.');
}
