#!/usr/bin/env node
/**
 * PayOps — CORE lane harness (substrate contract + provider inventory + friction).
 * Usage: node payops-check.mjs [--write] [--json]
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const BRIDGE = join(ROOT, '..', 'bridge-os');
const SPEC = join(ROOT, 'pm/spec/payops-as-a-service.json');
const OPS = join(ROOT, 'docs/operations/payops-as-a-service.md');
const OUT = join(ROOT, 'audit/evidence/payops-check-latest.json');
const FLEET_OUT = join(BRIDGE, 'pm/ci/ops-lanes-100/payops-fleet-latest.json');
const FRICTION = join(ROOT, 'pm/payops-friction-register.json');
const SUBSTRATE = join(ROOT, 'pm/payops-substrate-contract.json');
const DOMAIN_REGISTRY = join(BRIDGE, 'pm/spec/payops-domain-registry.json');
const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');

function runProvidersCheck() {
  const script = join(ROOT, 'platform/scripts/payops-providers-check.mjs');
  if (!existsSync(script)) return { ok: false, detail: 'payops-providers-check.mjs missing' };
  const args = [script];
  if (WRITE) args.push('--write');
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  return { ok: (r.status ?? 1) === 0, exitCode: r.status ?? 1 };
}

function main() {
  const gates = {};
  gates.spec = { ok: existsSync(SPEC) };
  gates.opsDoc = { ok: existsSync(OPS) };
  gates.frictionRegister = { ok: existsSync(FRICTION) };
  gates.substrateContract = { ok: existsSync(SUBSTRATE) };
  gates.domainRegistry = { ok: existsSync(DOMAIN_REGISTRY) };

  const providersRun = runProvidersCheck();
  gates.providersCheck = providersRun;

  const inventoryPath = join(ROOT, 'audit/evidence/payops-fleet-inventory-latest.json');
  gates.inventoryWitness = { ok: existsSync(inventoryPath) };

  let openP0 = 0;
  if (existsSync(FRICTION)) {
    const reg = JSON.parse(readFileSync(FRICTION, 'utf8'));
    const open = (reg.items ?? []).filter((i) => i.priority === 'P0' && i.status === 'open');
    openP0 = open.length;
    gates.openP0 = { ok: true, count: openP0, ids: open.map((i) => i.id), advisory: true };
  } else {
    gates.openP0 = { ok: false, count: 0 };
  }

  const structuralOk =
    gates.spec.ok &&
    gates.opsDoc.ok &&
    gates.frictionRegister.ok &&
    gates.substrateContract.ok &&
    gates.domainRegistry.ok &&
    gates.providersCheck.ok &&
    gates.inventoryWitness.ok;

  const witness = {
    schema: 'gtcx://fabric-os/payops-check/v1',
    opsLane: 'PayOps',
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
      `${JSON.stringify({ ...witness, schema: 'gtcx://bridge-os/payops-fleet/v1', fleetWitness: true }, null, 2)}\n`,
    );
  }

  if (JSON_OUT) console.log(JSON.stringify(witness, null, 2));
  else {
    for (const [k, v] of Object.entries(gates)) {
      console.log(`${v.ok !== false ? 'OK' : 'FAIL'} ${k}${v.count != null ? ` (${v.count})` : ''}`);
    }
    console.log(`\n${structuralOk ? 'PASS' : 'FAIL'} — PayOps CORE harness`);
    if (WRITE) console.log(`witness: ${OUT}`);
  }
  process.exit(structuralOk ? 0 : 1);
}

main();
