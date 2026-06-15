#!/usr/bin/env node
/**
 * CommOps — CORE lane harness (substrate + deliverability + fleet witness).
 * Usage: node commops-check.mjs [--write] [--json]
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const BRIDGE = join(ROOT, '..', 'bridge-os');
const SPEC = join(ROOT, 'pm/spec/commops-as-a-service.json');
const OPS = join(ROOT, 'docs/operations/commops-as-a-service.md');
const OUT = join(ROOT, 'audit/evidence/commops-check-latest.json');
const FLEET_OUT = join(BRIDGE, 'pm/ci/ops-lanes-100/commops-fleet-latest.json');
const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');

function runDeliverabilityCheck() {
  const script = join(ROOT, 'platform/scripts/commops-deliverability-check.mjs');
  if (!existsSync(script)) return { ok: false, detail: 'commops-deliverability-check.mjs missing' };
  const args = [script];
  if (WRITE) args.push('--write');
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  return { ok: (r.status ?? 1) === 0, exitCode: r.status ?? 1 };
}

function main() {
  const gates = {};
  gates.spec = { ok: existsSync(SPEC) };
  gates.opsDoc = { ok: existsSync(OPS) };
  gates.frictionRegister = { ok: existsSync(join(ROOT, 'pm/commops-friction-register.json')) };
  gates.substrateContract = { ok: existsSync(join(ROOT, 'pm/commops-substrate-contract.json')) };

  const deliverabilityRun = runDeliverabilityCheck();
  gates.deliverabilityCheck = deliverabilityRun;

  const deliverabilityPath = join(ROOT, 'audit/evidence/commops-deliverability-check-latest.json');
  gates.deliverabilityWitness = { ok: existsSync(deliverabilityPath) };

  const structuralOk =
    gates.spec.ok &&
    gates.opsDoc.ok &&
    gates.frictionRegister.ok &&
    gates.substrateContract.ok &&
    gates.deliverabilityCheck.ok &&
    gates.deliverabilityWitness.ok;

  const witness = {
    schema: 'gtcx://fabric-os/commops-check/v1',
    opsLane: 'CommOps',
    checkedAt: new Date().toISOString(),
    owner: 'fabric-os',
    branch: 'feature/fabric-ops-w1',
    gates,
    ok: structuralOk,
    handoff: 'XR-BRIDGE-CORE-OPS-FABRIC-W1-001',
  };

  if (WRITE) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, `${JSON.stringify(witness, null, 2)}\n`);
    mkdirSync(dirname(FLEET_OUT), { recursive: true });
    writeFileSync(
      FLEET_OUT,
      `${JSON.stringify({ ...witness, schema: 'gtcx://bridge-os/commops-fleet/v1', fleetWitness: true }, null, 2)}\n`,
    );
  }

  if (JSON_OUT) console.log(JSON.stringify(witness, null, 2));
  else {
    for (const [k, v] of Object.entries(gates)) {
      console.log(`${v.ok !== false ? 'OK' : 'FAIL'} ${k}`);
    }
    console.log(`\n${structuralOk ? 'PASS' : 'FAIL'} — CommOps CORE harness`);
    if (WRITE) console.log(`witness: ${OUT}`);
  }
  process.exit(structuralOk ? 0 : 1);
}

main();
