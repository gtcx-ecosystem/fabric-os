#!/usr/bin/env node
/** Forwards to baseline-os `baseline start` (full chain SSOT). */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const DEFAULT_BIN = 'platform/packages/baselineos/dist/cli/bin.js';
const MARKERS = [
  join('platform', 'scripts', 'ecosystem', 'repo-session-core.mjs'),
  join('03-platform', 'scripts', 'ecosystem', 'repo-session-core.mjs'),
];

function findBaselineOsRoot(fromDir = process.cwd()) {
  const names = ['baseline-os', 'baselineOS'];
  const candidates = [];
  if (process.env.BASELINE_OS_ROOT) candidates.push(resolve(process.env.BASELINE_OS_ROOT));
  if (process.env.GTCX_ECOSYSTEM_ROOT) {
    for (const n of names) candidates.push(join(process.env.GTCX_ECOSYSTEM_ROOT, n));
  }
  let dir = resolve(fromDir);
  for (let i = 0; i < 6; i++) {
    for (const n of names) candidates.push(join(dir, n), join(dir, '..', n));
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  for (const root of [...new Set(candidates.map(resolve))]) {
    if (root && MARKERS.some((m) => existsSync(join(root, m)))) return root;
  }
  return null;
}

const root = findBaselineOsRoot();
if (!root) {
  console.error('ERROR: baseline-os not found.');
  process.exit(1);
}
const contract = join(root, 'config/agent-consumption-contract.json');
const binRel = existsSync(contract)
  ? (JSON.parse(readFileSync(contract, 'utf8')).baselineosBinRel ?? DEFAULT_BIN)
  : DEFAULT_BIN;
const bin = join(root, binRel);
if (!existsSync(bin)) {
  console.error(`ERROR: baselineos CLI not built: ${bin}`);
  process.exit(1);
}
process.exit(
  spawnSync(process.execPath, [bin, 'start', ...process.argv.slice(2)], { stdio: 'inherit', cwd: process.cwd() })
    .status ?? 1,
);
