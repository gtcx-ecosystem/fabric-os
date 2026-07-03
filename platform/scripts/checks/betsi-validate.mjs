#!/usr/bin/env node
/**
 * betsi:validate — structural + fleet-consistency validator (BETSI MPR/SIGNAL
 * hardening: Compliance, Safeguards, Monitoring).
 *  - framework SoR: well-formed (5 domains with families, stages S0-S4, honestyRule).
 *  - fleet index: every listed repo's declared stage matches its on-disk contract
 *    (where the sibling repo is present) — catches index-vs-reality drift.
 * Structural failures FAIL the check.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '../../..');
const STAGES = ['S0', 'S1', 'S2', 'S3', 'S4'];
const DOMAINS = ['B', 'E', 'T', 'S', 'I'];

export function validateFramework(fw) {
  const errs = [];
  if (!fw.honestyRule) errs.push('framework: missing honestyRule');
  if (!Array.isArray(fw.maturityStages) || fw.maturityStages.length < 5) errs.push('framework: needs 5 maturity stages');
  const ids = (fw.domains ?? []).map((d) => d.id);
  for (const d of DOMAINS) if (!ids.includes(d)) errs.push(`framework: missing domain ${d}`);
  for (const d of fw.domains ?? []) {
    if (!Array.isArray(d.families) || d.families.length === 0) errs.push(`framework: domain ${d.id} has no families`);
    for (const f of d.families ?? []) {
      if (!f.id || !f.evidenceType || !Array.isArray(f.standardRefs)) errs.push(`framework: family ${d.id}/${f.id ?? '?'} malformed`);
    }
  }
  return errs;
}

export function validateContract(c) {
  const errs = [];
  for (const k of ['repo', 'targetStage', 'domains']) if (!(k in c)) errs.push(`contract: missing ${k}`);
  if (c.targetStage && !STAGES.includes(c.targetStage)) errs.push(`contract: invalid targetStage ${c.targetStage}`);
  for (const [id, decl] of Object.entries(c.domains ?? {})) {
    if (decl.stage && !STAGES.includes(decl.stage)) errs.push(`contract: domain ${id} invalid stage`);
    if (!Array.isArray(decl.artifacts)) errs.push(`contract: domain ${id} artifacts must be an array`);
  }
  return errs;
}

/** Fleet-index vs on-disk contracts: index must not overstate a repo's stage. */
export function validateFleetConsistency(root, fleet) {
  const errs = [];
  for (const [repo, entry] of Object.entries(fleet.repos ?? {})) {
    const contractPath = repo === 'fabric-os' ? join(root, 'machine/spec/betsi-contract.pin.json') : join(root, '..', repo, 'machine/spec/betsi-contract.pin.json');
    if (!existsSync(contractPath)) {
      if (entry.stage !== 'S0') errs.push(`fleet: ${repo} listed ${entry.stage} but no contract on disk (should be S0)`);
      continue;
    }
    const c = JSON.parse(readFileSync(contractPath, 'utf8'));
    if (c.targetStage !== entry.stage) errs.push(`fleet: ${repo} index=${entry.stage} but contract=${c.targetStage} (drift)`);
  }
  return errs;
}

export function runValidate(root = ROOT) {
  const errs = [];
  const fwPath = join(root, 'machine/spec/betsi-framework.json');
  const flPath = join(root, 'machine/spec/betsi-fleet-index.json');
  if (!existsSync(fwPath)) return ['betsi-framework.json missing'];
  errs.push(...validateFramework(JSON.parse(readFileSync(fwPath, 'utf8'))));
  const cPath = join(root, 'machine/spec/betsi-contract.pin.json');
  if (existsSync(cPath)) errs.push(...validateContract(JSON.parse(readFileSync(cPath, 'utf8'))));
  if (existsSync(flPath)) errs.push(...validateFleetConsistency(root, JSON.parse(readFileSync(flPath, 'utf8'))));
  return errs;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const errs = runValidate();
  if (errs.length) {
    console.error(`betsi:validate FAIL — ${errs.length} structural/consistency error(s):`);
    errs.slice(0, 20).forEach((e) => console.error('  ' + e));
    process.exit(1);
  }
  console.log('betsi:validate OK — framework well-formed; fleet index consistent with on-disk contracts');
}
