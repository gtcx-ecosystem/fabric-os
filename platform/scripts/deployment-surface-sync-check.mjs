#!/usr/bin/env node
/**
 * Deployment surface-sync checker.
 *
 * Closes the "agent forgot the infra strategy" loop: the deployment SoR
 * (machine/spec/deployment-ops-contract.json + deployment-fleet-matrix.json)
 * must stay referenced, at its current version, in the surfaces an agent
 * auto-loads at session start (.claude/CLAUDE.md, AGENTS.md). If the contract
 * version is bumped and the loaded surfaces are not re-synced, CI goes red.
 *
 * Also asserts this repo's own deployment-profile.json is present and its
 * declared role matches the fleet matrix — the per-repo econtract binding.
 *
 * Flags: --write (persist witness), --json (machine output), --strict.
 * Exits non-zero on any failed gate.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = join(ROOT, 'audit/evidence/deployment-surface-sync-check-latest.json');
const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');

const REPO = 'fabric-os';
const CONTRACT_REL = 'machine/spec/deployment-ops-contract.json';
const MATRIX_REL = 'machine/spec/deployment-fleet-matrix.json';
const PROFILE_REL = 'operations/deployment-profile.json';

// Surfaces an agent auto-loads at session start. These must carry the strategy.
const LOADED_SURFACES = ['.claude/CLAUDE.md', 'AGENTS.md'];

// Tokens proving the doctrine (not just a pointer) is present in each surface.
const REQUIRED_TOKENS = [
  'Infrastructure & Deployment Strategy (always-loaded)',
  CONTRACT_REL,
  'af-south-1',
  'CodeBuild',
  'Argo CD',
];

const gates = [];
function gate(id, ok, detail = '') {
  gates.push({ id, ok: Boolean(ok), detail });
}

function readText(rel) {
  return existsSync(join(ROOT, rel)) ? readFileSync(join(ROOT, rel), 'utf8') : null;
}
function readJson(rel) {
  return JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
}

// SoR must exist and declare a version.
gate('sor:contract-exists', existsSync(join(ROOT, CONTRACT_REL)), CONTRACT_REL);
gate('sor:matrix-exists', existsSync(join(ROOT, MATRIX_REL)), MATRIX_REL);

const contract = existsSync(join(ROOT, CONTRACT_REL)) ? readJson(CONTRACT_REL) : {};
const matrix = existsSync(join(ROOT, MATRIX_REL)) ? readJson(MATRIX_REL) : {};
const version = contract.version ?? '';
gate('sor:contract-version', /^\d+\.\d+\.\d+$/.test(version), version);

// Every auto-loaded surface must carry the doctrine tokens AND the current version.
for (const surface of LOADED_SURFACES) {
  const text = readText(surface);
  if (text === null) {
    gate('surface:' + surface + ':exists', false, 'missing');
    continue;
  }
  gate('surface:' + surface + ':exists', true, surface);
  for (const token of REQUIRED_TOKENS) {
    gate('surface:' + surface + ':token:' + token, text.includes(token), token);
  }
  // Version-sync: bumping the contract forces the loaded surface to be re-synced.
  gate(
    'surface:' + surface + ':version-synced',
    version !== '' && text.includes('`v' + version + '`'),
    'expects `v' + version + '`',
  );
}

// Source partial must exist (agent-sync would drop the section without it).
gate(
  'source:partial-exists',
  existsSync(join(ROOT, '.agent/deployment-strategy-pointer.md')),
  '.agent/deployment-strategy-pointer.md',
);

// Per-repo econtract: this repo's profile must be present and role-correct vs the matrix.
gate('profile:exists', existsSync(join(ROOT, PROFILE_REL)), PROFILE_REL);
if (existsSync(join(ROOT, PROFILE_REL))) {
  const profile = readJson(PROFILE_REL);
  const matrixEntry = (matrix.repos ?? []).find((r) => r.repo === REPO);
  gate('profile:role-declared', typeof profile.role === 'string' && profile.role.length > 0, profile.role ?? '(none)');
  gate('profile:matrix-entry', Boolean(matrixEntry), REPO);
  gate(
    'profile:role-matches-matrix',
    Boolean(matrixEntry) && profile.role === matrixEntry.role,
    `profile=${profile.role} matrix=${matrixEntry?.role}`,
  );
  gate(
    'profile:contract-ref',
    profile.deploymentOpsContract === CONTRACT_REL,
    profile.deploymentOpsContract,
  );
  // Role in the matrix must be one the matrix actually defines.
  gate(
    'profile:role-defined',
    Boolean(matrixEntry) && Boolean((matrix.roles ?? {})[matrixEntry.role]),
    matrixEntry?.role,
  );
}

const ok = gates.every((g) => g.ok);
const witness = {
  $schema: 'gtcx://fabric-os/deployment-surface-sync-check/v1',
  version: '1.0.0',
  updated: new Date().toISOString(),
  repo: REPO,
  contractVersion: version,
  ok,
  gates,
};

if (WRITE) {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(witness, null, 2) + '\n');
}

if (JSON_OUT) {
  console.log(JSON.stringify(witness, null, 2));
} else {
  console.log('=== Deployment surface-sync check ===\n');
  for (const g of gates) {
    console.log((g.ok ? 'OK' : 'FAIL') + ' ' + g.id + (g.detail ? ' — ' + g.detail : ''));
  }
  console.log('\n' + (ok ? 'PASS' : 'FAIL') + ' — ' + gates.filter((g) => g.ok).length + '/' + gates.length);
  if (WRITE) console.log('witness: ' + OUT);
}

process.exit(ok ? 0 : 1);
