#!/usr/bin/env node
/**
 * RevOps — register-host rollup (friction + unit economics + pricing).
 * Usage: node revops-check.mjs [--write] [--json]
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const BRIDGE = join(ROOT, '..', 'bridge-os');
const OPS = join(ROOT, 'docs/operations/revops-as-a-service.md');
const OUT = join(ROOT, 'audit/evidence/revops-check-latest.json');
const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');

const CHECKS = [
  ['revops:friction:check:write', 'platform/scripts/revops-friction-check.mjs'],
  ['revops:unit-economics:check:write', 'platform/scripts/revops-unit-economics-check.mjs'],
  ['revops:pricing:check:write', 'platform/scripts/revops-pricing-check.mjs'],
];

const WITNESS_PATHS = [
  'audit/evidence/revops-friction-check-latest.json',
  'audit/evidence/revops-unit-economics-latest.json',
  'audit/evidence/revops-pricing-check-latest.json',
];

function runCheck(scriptName, scriptFile) {
  const script = join(ROOT, scriptFile);
  if (!existsSync(script)) return { ok: false, skipped: true };
  const args = [script];
  if (WRITE) args.push('--write');
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 120_000 });
  return { ok: (r.status ?? 1) === 0, exitCode: r.status ?? 1 };
}

function main() {
  const gates = {};
  gates.opsDoc = { ok: existsSync(OPS) };
  gates.revopsRegister = { ok: existsSync(join(ROOT, 'pm/revops-friction-register.json')) };
  gates.gtmRegister = { ok: existsSync(join(ROOT, 'pm/gtm-friction-register.json')) };
  gates.pricingStrategy = { ok: existsSync(join(ROOT, 'pm/revops-pricing-strategy.json')) };
  gates.bridgeSpec = { ok: existsSync(join(BRIDGE, 'pm/spec/revops-as-a-service.json')) };

  for (const [script, file] of CHECKS) {
    const key = script.replace(/:check:write$/, '').replace(/:/g, '_').replace(/-/g, '_');
    gates[key] = runCheck(script, file);
  }

  const structuralOk =
    gates.opsDoc.ok &&
    gates.revopsRegister.ok &&
    gates.gtmRegister.ok &&
    gates.pricingStrategy.ok &&
    gates.bridgeSpec.ok &&
    CHECKS.every(([, file]) => {
      const script = join(ROOT, file);
      if (!existsSync(script)) return false;
      const key = CHECKS.find((c) => c[1] === file)?.[0]
        .replace(/:check:write$/, '')
        .replace(/:/g, '_')
        .replace(/-/g, '_');
      return gates[key]?.ok;
    }) &&
    WITNESS_PATHS.every((rel) => {
      const path = join(ROOT, rel);
      if (!existsSync(path)) return false;
      try {
        return JSON.parse(readFileSync(path, 'utf8')).ok === true;
      } catch {
        return false;
      }
    });

  const witness = {
    schema: 'gtcx://fabric-os/revops-check/v1',
    opsLane: 'RevOps',
    checkedAt: new Date().toISOString(),
    owner: 'bridge-os',
    registerHost: 'fabric-os',
    branch: 'feature/fabric-ops-w1',
    mergedFrom: 'feature/revlops-lane',
    gates,
    ok: structuralOk,
    handoff: 'OPS-FABRIC-W1-REVOPS-MERGE',
  };

  if (WRITE) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, `${JSON.stringify(witness, null, 2)}\n`);
  }

  if (JSON_OUT) console.log(JSON.stringify(witness, null, 2));
  else {
    for (const [k, v] of Object.entries(gates)) {
      console.log(`${v.ok !== false ? 'OK' : 'FAIL'} ${k}`);
    }
    console.log(`\n${structuralOk ? 'PASS' : 'FAIL'} — RevOps register-host rollup`);
    if (WRITE) console.log(`witness: ${OUT}`);
  }
  process.exit(structuralOk ? 0 : 1);
}

main();
