#!/usr/bin/env node
/**
 * Resolve baseline-os session tooling paths (fabric-os owner repo).
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FABRIC_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export function fabricRoot() {
  return FABRIC_ROOT;
}

export function resolveBaselineOsRoot() {
  const candidates = [
    process.env.GTCX_BASELINE_OS_ROOT,
    process.env.GTCX_ECOSYSTEM_ROOT ? join(process.env.GTCX_ECOSYSTEM_ROOT, 'baseline-os') : null,
    join(FABRIC_ROOT, '../baseline-os'),
    join(FABRIC_ROOT, '../../baseline-os'),
  ].filter(Boolean);

  for (const root of candidates) {
    const script = join(root, 'platform/scripts/agent/session-open-items.mjs');
    if (existsSync(script)) return resolve(root);
  }
  return null;
}

export function sessionAgentScript(name) {
  const baseline = resolveBaselineOsRoot();
  if (!baseline) return null;
  return join(baseline, 'platform/scripts/agent', name);
}

export function spawnSessionScript(scriptName, args, cwd = FABRIC_ROOT) {
  const script = sessionAgentScript(scriptName);
  if (!script) {
    return { ok: false, status: 1, stdout: '', stderr: 'baseline-os session scripts not found' };
  }
  const r = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  return { ok: r.status === 0, status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}
