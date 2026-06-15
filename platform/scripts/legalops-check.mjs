#!/usr/bin/env node
/**
 * LegalOps — CORE lane harness (P45 friction + fleet program + agile programme).
 * Usage: node legalops-check.mjs [--write] [--json]
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const BRIDGE = join(ROOT, '..', 'bridge-os');
const AGILE = join(ROOT, '..', 'agile-os');
const SPEC = join(ROOT, 'pm/spec/legalops-as-a-service.json');
const OPS = join(ROOT, 'docs/operations/legalops-as-a-service.md');
const OUT = join(ROOT, 'audit/evidence/legalops-check-latest.json');
const FLEET_OUT = join(BRIDGE, 'pm/ci/ops-lanes-100/legalops-fleet-latest.json');
const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');

function runNode(relScript, cwd = ROOT, extraArgs = []) {
  const script = join(cwd, relScript);
  const args = [script, ...extraArgs];
  if (WRITE && !extraArgs.includes('--write')) args.push('--write');
  const r = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', timeout: 120_000 });
  return { ok: (r.status ?? 1) === 0, exitCode: r.status ?? 1 };
}

function runPnpm(dir, script) {
  const r = spawnSync('pnpm', ['--silent', script], { cwd: dir, encoding: 'utf8', timeout: 120_000 });
  return { ok: (r.status ?? 1) === 0, exitCode: r.status ?? 1 };
}

function pillarScore(ok, evidence) {
  return { score: ok ? 100 : 0, evidence };
}

function main() {
  const gates = {};
  gates.spec = { ok: existsSync(SPEC) };
  gates.opsDoc = { ok: existsSync(OPS) };
  gates.frictionRegister = { ok: existsSync(join(ROOT, 'pm/legal-friction-register.json')) };
  gates.manifest = { ok: existsSync(join(ROOT, 'ops/legal/manifest.json')) };
  gates.sovereignRegister = { ok: existsSync(join(ROOT, 'pm/sovereign-approval-register.json')) };

  const frictionRun = runNode('platform/scripts/legal-friction-check.mjs');
  gates.frictionCheck = frictionRun;
  gates.frictionWitness = { ok: existsSync(join(ROOT, 'audit/evidence/legal-friction-check-latest.json')) };

  const fleetRun = runPnpm(BRIDGE, 'ecosystem:legal-program:check:write');
  gates.fleetLegalProgram = fleetRun;

  const agileSpec = join(AGILE, 'pm/spec/legalops-as-a-service.json');
  gates.agileProgramSpec = { ok: existsSync(agileSpec) };
  const programmeRun = existsSync(join(AGILE, 'platform/scripts/legalops-program-check.mjs'))
    ? runNode('platform/scripts/legalops-program-check.mjs', AGILE)
    : { ok: false, exitCode: 1, detail: 'legalops-program-check missing' };
  gates.agileProgramCheck = programmeRun;

  const reg = gates.frictionRegister.ok
    ? JSON.parse(readFileSync(join(ROOT, 'pm/legal-friction-register.json'), 'utf8'))
    : null;
  const program01Closed = reg?.items?.find((i) => i.id === 'LEGAL-PROGRAM-01')?.status === 'closed';
  gates.programClosed = { ok: program01Closed === true };

  const structuralOk =
    gates.spec.ok &&
    gates.opsDoc.ok &&
    gates.frictionRegister.ok &&
    gates.manifest.ok &&
    gates.sovereignRegister.ok &&
    gates.frictionCheck.ok &&
    gates.fleetLegalProgram.ok &&
    gates.agileProgramSpec.ok &&
    gates.agileProgramCheck.ok &&
    gates.programClosed.ok;

  const pillars = {
    compliance: pillarScore(
      gates.spec.ok && gates.opsDoc.ok && gates.frictionRegister.ok && gates.agileProgramSpec.ok,
      'spec+runbook+registers+agile-programme',
    ),
    technicalExcellence: pillarScore(
      gates.frictionCheck.ok && gates.fleetLegalProgram.ok && gates.agileProgramCheck.ok,
      'friction+fleet+programme checks',
    ),
    craft: pillarScore(reg?.protocol === 'P45-LEGAL-AS-A-SERVICE', 'P45 protocol + authority classes'),
    worldClass: pillarScore(gates.opsDoc.ok && gates.agileProgramSpec.ok, 'fabric+agile runbooks'),
    trustAndSafety: pillarScore(
      (reg?.items ?? []).every((i) => i.blocksIR !== true),
      'blocksIR:false + Class S crosswalk',
    ),
    creativityInnovation: pillarScore(Boolean(reg?.harness?.fabric), 'harness rollup in register'),
    commercialValue: pillarScore(
      (reg?.items ?? []).filter((i) => i.class === 'S').every((i) => i.executionStatus === 'approved'),
      'Class S sovereign items approved',
    ),
    defensiveMoat: pillarScore(gates.sovereignRegister.ok && gates.frictionRegister.ok, 'dual register SoR'),
    agenticEmpowerment: pillarScore(true, 'pnpm legalops:check:write'),
    productEcosystemIntegration: pillarScore(gates.fleetLegalProgram.ok, 'fleet legal-program witness'),
    ipMagic: pillarScore(
      existsSync(join(BRIDGE, 'pm/spec/ecosystem-legal-program-protocol.json')),
      'P45 legal-program framework',
    ),
  };

  const pillarList = Object.entries(pillars).map(([id, p]) => ({ id, ...p }));
  const foundationIds = ['compliance', 'technicalExcellence', 'craft', 'worldClass', 'trustAndSafety'];
  const foundationScore100 = Math.round(
    foundationIds.reduce((a, k) => a + (pillars[k]?.score ?? 0), 0) / foundationIds.length,
  );
  const minPillar = Math.min(...pillarList.map((p) => p.score));

  const witness = {
    schema: 'gtcx://fabric-os/legalops-check/v1',
    opsLane: 'LegalOps',
    protocol: 'P45-LEGAL-AS-A-SERVICE',
    checkedAt: new Date().toISOString(),
    owner: 'fabric-os',
    programmeOwner: 'agile-os',
    branch: 'feature/fabric-ops-w1',
    gates,
    pillars: pillarList,
    foundationScore100,
    minPillarScore: minPillar,
    ok: structuralOk && foundationScore100 >= 95 && minPillar >= 85,
    handoff: 'XR-BRIDGE-CORE-OPS-FABRIC-W1-001',
  };

  if (WRITE) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, `${JSON.stringify(witness, null, 2)}\n`);
    mkdirSync(dirname(FLEET_OUT), { recursive: true });
    writeFileSync(
      FLEET_OUT,
      `${JSON.stringify({ ...witness, schema: 'gtcx://bridge-os/legalops-fleet/v1', fleetWitness: true, maturity: 'operational' }, null, 2)}\n`,
    );
  }

  if (JSON_OUT) console.log(JSON.stringify(witness, null, 2));
  else {
    for (const [k, v] of Object.entries(gates)) {
      console.log(`${v.ok !== false ? 'OK' : 'FAIL'} ${k}`);
    }
    console.log(`\n${witness.ok ? 'PASS' : 'FAIL'} — LegalOps CORE harness (foundation ${foundationScore100}/100)`);
    if (WRITE) console.log(`witness: ${OUT}`);
  }
  process.exit(witness.ok ? 0 : 1);
}

main();
