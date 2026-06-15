#!/usr/bin/env node
/**
 * RevOps — fleet unit economics witness (REV-ECON-01).
 * Links product-goals economics to five-pillar composite + friction register.
 * Usage: node revops-unit-economics-check.mjs [--write] [--json]
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const PRODUCT_GOALS = join(ROOT, 'pm/spec/product-goals.json');
const FIVE_PILLAR = join(ROOT, 'audit/evidence/five-pillar-latest.json');
const REVOPS_REG = join(ROOT, 'pm/revops-friction-register.json');
const OUT = join(ROOT, 'audit/evidence/revops-unit-economics-latest.json');
const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');

const gates = {};

gates.productGoals = { ok: existsSync(PRODUCT_GOALS) };
gates.economicsSection = { ok: false };
gates.fivePillarWitness = { ok: existsSync(FIVE_PILLAR) };
gates.revopsRegister = { ok: existsSync(REVOPS_REG) };
gates.revEcon01 = { ok: false, status: 'missing' };

if (existsSync(PRODUCT_GOALS)) {
  const pg = JSON.parse(readFileSync(PRODUCT_GOALS, 'utf8'));
  const econ = pg.economics;
  gates.economicsSection = {
    ok: Boolean(econ?.unitEconomics?.witness && econ?.finOpsRollup?.command),
    witness: econ?.unitEconomics?.witness ?? null,
  };
}

if (existsSync(FIVE_PILLAR)) {
  const fp = JSON.parse(readFileSync(FIVE_PILLAR, 'utf8'));
  gates.compositeRollup = {
    ok: typeof fp.composite100 === 'number',
    composite100: fp.composite100,
    mode: fp.compositeMode ?? null,
  };
} else {
  gates.compositeRollup = { ok: false };
}

if (existsSync(REVOPS_REG)) {
  const reg = JSON.parse(readFileSync(REVOPS_REG, 'utf8'));
  const item = (reg.items ?? []).find((i) => i.id === 'REV-ECON-01');
  gates.revEcon01 = {
    ok: item?.status === 'done',
    status: item?.status ?? 'missing',
  };
}

const structuralOk =
  gates.productGoals.ok &&
  gates.economicsSection.ok &&
  gates.fivePillarWitness.ok &&
  gates.compositeRollup.ok &&
  gates.revopsRegister.ok &&
  gates.revEcon01.ok;

const witness = {
  schema: 'gtcx://fabric-os/revops-unit-economics/v1',
  opsLane: 'RevOps',
  frictionItem: 'REV-ECON-01',
  checkedAt: new Date().toISOString(),
  owner: 'bridge-os',
  registerHost: 'fabric-os',
  gates,
  ok: structuralOk,
};

if (WRITE) {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, `${JSON.stringify(witness, null, 2)}\n`);
}

if (JSON_OUT) console.log(JSON.stringify(witness, null, 2));
else {
  for (const [k, v] of Object.entries(gates)) {
    const extra =
      v.composite100 != null
        ? ` (${v.composite100})`
        : v.status
          ? ` (${v.status})`
          : '';
    console.log(`${v.ok ? 'OK' : 'FAIL'} ${k}${extra}`);
  }
  console.log(`\n${structuralOk ? 'PASS' : 'FAIL'} — RevOps unit economics witness`);
  if (WRITE) console.log(`witness: ${OUT}`);
}
process.exit(structuralOk ? 0 : 1);
