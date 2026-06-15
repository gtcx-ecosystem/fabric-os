#!/usr/bin/env node
/**
 * Passthrough to baseline-os session:open-items (P51 inventory synthesis).
 */
import { spawnSync } from 'node:child_process';
import { sessionAgentScript, fabricRoot } from './resolve-session-tooling.mjs';

const script = sessionAgentScript('session-open-items.mjs');
if (!script) {
  console.error('baseline-os not found — cannot run session:open-items');
  process.exit(1);
}

const args = process.argv.slice(2);
const r = spawnSync(process.execPath, [script, ...args], {
  cwd: fabricRoot(),
  encoding: 'utf8',
  stdio: 'inherit',
  maxBuffer: 32 * 1024 * 1024,
});
process.exit(r.status ?? 1);
