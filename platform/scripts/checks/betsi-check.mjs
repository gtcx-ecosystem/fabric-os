#!/usr/bin/env node
/**
 * betsi:check — BETSI audit-readiness gate.
 * Reads a repo's betsi-contract.pin.json, and for each domain at its declared
 * stage verifies every required evidence artifact EXISTS on disk. Honesty gate:
 * a claimed control with a non-resolving evidence path is a `gap` and FAILS the
 * check — a stage cannot be claimed it cannot back. Emits a witness + gap list.
 *
 * Usage:
 *   node betsi-check.mjs [--repo-root <dir>] [--contract <path>] [--write]
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = join(HERE, '../../..');

const FRAMEWORK_DOMAINS = ['B', 'E', 'T', 'S', 'I'];

/** Integrity gate: every framework domain must be declared OR in notApplicable
 *  with a non-empty reason. Closes the "silently drop an applicable domain to
 *  hide a gap" hole. */
export function domainCoverage(contract) {
  const declared = new Set(Object.keys(contract.domains ?? {}));
  const na = contract.notApplicable ?? {};
  const uncovered = FRAMEWORK_DOMAINS.filter(
    (d) => !declared.has(d) && !(typeof na[d] === 'string' && na[d].trim().length > 0)
  );
  return uncovered; // empty = fully covered
}

export function evaluate(repoRoot, contract) {
  const domains = [];
  let anyGap = false;
  const uncovered = domainCoverage(contract);
  if (uncovered.length) anyGap = true;
  for (const [domainId, decl] of Object.entries(contract.domains ?? {})) {
    const artifacts = (decl.artifacts ?? []).map((a) => {
      // paths may be repo-relative or cross-repo (../repo/...) — resolve against repoRoot
      const resolved = a.path.startsWith('../') ? join(repoRoot, '..', a.path.slice(3)) : join(repoRoot, a.path);
      const exists = existsSync(resolved);
      return { family: a.family, path: a.path, exists };
    });
    const gaps = artifacts.filter((a) => !a.exists);
    if (gaps.length) anyGap = true;
    domains.push({
      domain: domainId,
      declaredStage: decl.stage,
      satisfied: gaps.length === 0,
      artifactCount: artifacts.length,
      gaps: gaps.map((g) => `${g.family}: ${g.path}`),
    });
  }
  return {
    repo: contract.repo,
    targetStage: contract.targetStage,
    ok: !anyGap,
    achievedStage: anyGap ? 'below-target' : contract.targetStage,
    uncoveredDomains: uncovered,
    domains,
  };
}

export function runCheck({ repoRoot = DEFAULT_ROOT, contractPath = null } = {}) {
  const cpath = contractPath ?? join(repoRoot, 'machine/spec/betsi-contract.pin.json');
  if (!existsSync(cpath)) {
    return { repo: '(unpinned)', ok: true, achievedStage: 'S0', domains: [], note: 'no BETSI contract — S0 (unprovisioned)' };
  }
  const contract = JSON.parse(readFileSync(cpath, 'utf8'));
  return evaluate(repoRoot, contract);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rootIdx = process.argv.indexOf('--repo-root');
  const cIdx = process.argv.indexOf('--contract');
  const result = runCheck({
    repoRoot: rootIdx > -1 ? process.argv[rootIdx + 1] : DEFAULT_ROOT,
    contractPath: cIdx > -1 ? process.argv[cIdx + 1] : null,
  });
  if (process.argv.includes('--write')) {
    const out = join(rootIdx > -1 ? process.argv[rootIdx + 1] : DEFAULT_ROOT, 'audit/evidence/betsi-latest.json');
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, `${JSON.stringify({ ...result, generatedAt: '2026-07-03' }, null, 2)}\n`);
  }
  if (result.note) console.log(`betsi:check — ${result.repo}: ${result.note}`);
  else if (result.ok) console.log(`betsi:check OK — ${result.repo} at ${result.achievedStage} (all ${result.domains.length} domains' evidence resolves)`);
  else {
    console.error(`betsi:check FAIL — ${result.repo} below target ${result.targetStage}:`);
    if (result.uncoveredDomains?.length) {
      console.error(`  uncovered domains (declare or justify notApplicable): ${result.uncoveredDomains.join(', ')}`);
    }
    for (const d of result.domains.filter((x) => !x.satisfied)) {
      console.error(`  domain ${d.domain} (${d.declaredStage}): ${d.gaps.length} missing evidence — ${d.gaps.slice(0, 3).join('; ')}`);
    }
  }
  process.exit(result.ok ? 0 : 1);
}
