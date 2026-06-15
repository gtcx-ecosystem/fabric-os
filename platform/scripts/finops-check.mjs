#!/usr/bin/env node
/**
 * FinOps — CORE lane harness (cloud + governance + friction register).
 * Usage: node finops-check.mjs [--write] [--json]
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const BRIDGE = join(ROOT, '..', 'bridge-os');
const SPEC = join(ROOT, 'pm/spec/finops-as-a-service.json');
const OPS = join(ROOT, 'docs/operations/finops-as-a-service.md');
const OUT = join(ROOT, 'audit/evidence/finops-check-latest.json');
const FLEET_OUT = join(BRIDGE, 'pm/ci/ops-lanes-100/finops-fleet-latest.json');
const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');

const FRICTION = join(BRIDGE, 'pm/spec/finops-friction-register.json');
const POLICY = join(BRIDGE, 'pm/spec/environment-cost-policy.json');
const GOVERNANCE = join(BRIDGE, 'pm/spec/aws-cost-governance.json');
const INFRA_WITNESS = join(ROOT, 'audit/evidence/infra-aws-cost-optimization-latest.json');

function runInfraAudit() {
  const script = join(ROOT, 'platform/scripts/cost/run-infra-cost-audit.mjs');
  if (!existsSync(script)) return { ok: false, detail: 'run-infra-cost-audit.mjs missing' };
  const r = spawnSync(process.execPath, [script, '--write'], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 180_000,
  });
  return { ok: (r.status ?? 1) === 0, exitCode: r.status ?? 1 };
}

function main() {
  const gates = {};
  gates.spec = { ok: existsSync(SPEC) };
  gates.opsDoc = { ok: existsSync(OPS) };
  gates.frictionRegister = { ok: existsSync(FRICTION) };
  gates.policySoR = { ok: existsSync(POLICY) };
  gates.governanceSoR = { ok: existsSync(GOVERNANCE) };

  const infraRun = runInfraAudit();
  gates.infraCostAudit = infraRun;
  gates.infraWitness = { ok: existsSync(INFRA_WITNESS) };

  let openP0 = 0;
  if (existsSync(FRICTION)) {
    const reg = JSON.parse(readFileSync(FRICTION, 'utf8'));
    const open = (reg.items ?? []).filter((i) => i.priority === 'P0' && i.status === 'open');
    openP0 = open.length;
    gates.openP0 = { ok: openP0 === 0, count: openP0, ids: open.map((i) => i.id) };
  } else {
    gates.openP0 = { ok: false, count: 0 };
  }

  const structuralOk =
    gates.spec.ok &&
    gates.opsDoc.ok &&
    gates.frictionRegister.ok &&
    gates.policySoR.ok &&
    gates.governanceSoR.ok &&
    gates.infraCostAudit.ok &&
    gates.infraWitness.ok;

  const witness = {
    schema: 'gtcx://fabric-os/finops-check/v1',
    opsLane: 'FinOps',
    checkedAt: new Date().toISOString(),
    owner: 'fabric-os',
    branch: 'feature/fabric-ops-w1',
    gates,
    openP0,
    ok: structuralOk,
    handoff: 'XR-BRIDGE-CORE-OPS-FABRIC-W1-001',
  };

  if (WRITE) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, `${JSON.stringify(witness, null, 2)}\n`);
    mkdirSync(dirname(FLEET_OUT), { recursive: true });
    writeFileSync(
      FLEET_OUT,
      `${JSON.stringify({ ...witness, schema: 'gtcx://bridge-os/finops-fleet/v1', fleetWitness: true }, null, 2)}\n`,
    );
  }

  if (JSON_OUT) console.log(JSON.stringify(witness, null, 2));
  else {
    for (const [k, v] of Object.entries(gates)) {
      console.log(`${v.ok !== false ? 'OK' : 'FAIL'} ${k}`);
    }
    console.log(`\n${structuralOk ? 'PASS' : 'FAIL'} — FinOps CORE harness`);
    if (WRITE) console.log(`witness: ${OUT}`);
  }
  process.exit(structuralOk ? 0 : 1);
}

main();
