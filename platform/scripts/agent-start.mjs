#!/usr/bin/env node
/**
 * GTCX session start — forwards to baseline-os `baseline start` (full chain SSOT).
 * Then runs Protocol 51 session:post-start (ledger + protocol adherence capture).
 */
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { findBaselineOsRoot } from '../../baseline-os/03-platform/scripts/ecosystem/lib/resolve-baseline-os-root.mjs';

const baselineRoot = findBaselineOsRoot(process.cwd());
if (!baselineRoot) {
  console.error(
    'ERROR: baseline-os not found (side-by-side checkout or set GTCX_ECOSYSTEM_ROOT).',
  );
  console.error('Fallback: run `pnpm agent:next-work` and read 01-docs/04-ops/agent-universal-instructions.md');
  process.exit(1);
}

const baselineBin = join(baselineRoot, '03-platform/packages/baselineos/dist/cli/bin.js');
const passthrough = process.argv.slice(2);
const result = spawnSync(process.execPath, [baselineBin, 'start', ...passthrough], {
  stdio: 'inherit',
  cwd: process.cwd(),
});

if (result.status === 0) {
  const postStart = join(process.cwd(), 'platform/scripts/ecosystem/session/session-post-start.mjs');
  if (existsSync(postStart)) {
    const post = spawnSync(process.execPath, [postStart, '--quiet'], {
      cwd: process.cwd(),
      stdio: 'inherit',
    });
    if (post.status !== 0) {
      console.error('session:post-start failed (exit %s) — ledger may be incomplete', post.status);
    }
  }
}

process.exit(result.status ?? 1);
