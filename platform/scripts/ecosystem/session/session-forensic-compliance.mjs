#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { fabricRoot, sessionAgentScript } from './resolve-session-tooling.mjs';

const script = sessionAgentScript('session-forensic-compliance.mjs');
if (!script) {
  console.error('baseline-os not found');
  process.exit(1);
}
const r = spawnSync(process.execPath, [script, ...process.argv.slice(2)], { cwd: fabricRoot(), stdio: 'inherit' });
process.exit(r.status ?? 1);
