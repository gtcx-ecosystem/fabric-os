#!/usr/bin/env node
/**
 * Post-start session capture — Protocol 51 (runs after baseline start).
 *
 * - Ensures compliance bootstrap (ledger + session.compliance)
 * - Records protocol.observed for P51, P22
 * - Records ops:check / conduct gate outcomes when available
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fabricRoot, sessionAgentScript, spawnSessionScript } from './resolve-session-tooling.mjs';

const ROOT = fabricRoot();
const QUIET = process.argv.includes('--quiet');
const JSON_OUT = process.argv.includes('--json');

function loadJson(path) {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

function record(type, category, summary, refs = []) {
  const script = sessionAgentScript('session-ledger-record.mjs');
  if (!script) return { ok: false };
  const args = [
    '--category',
    category,
    '--type',
    type,
    '--summary',
    summary,
    ...(refs.length ? ['--refs', refs.join(',')] : []),
    '--status',
    'resolved',
  ];
  const r = spawnSync(process.execPath, [script, ...args], { cwd: ROOT, encoding: 'utf8' });
  return { ok: r.status === 0, stderr: r.stderr };
}

function runPkgScript(name) {
  const r = spawnSync('pnpm', [name], { cwd: ROOT, encoding: 'utf8', shell: true });
  return { ok: r.status === 0, status: r.status ?? 1, out: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().slice(0, 500) };
}

function main() {
  const steps = [];

  const compliance = spawnSessionScript('session-forensic-compliance.mjs', ['--bootstrap', '--write']);
  steps.push({ step: 'compliance:bootstrap', ok: compliance.ok });

  const meta = loadJson(join(ROOT, '.baseline/memory/session-last-start.json'));
  const nextWork = meta?.nextWork ?? {};
  const story =
    nextWork.next?.storyId ?? nextWork.nextWorkItem?.id ?? nextWork.next?.id ?? null;

  if (compliance.ok) {
    const p51 = record('protocol.observed', 'protocolAdherence', 'P51 forensic ledger bootstrap at session start', ['P51']);
    steps.push({ step: 'record P51', ok: p51.ok });
  }

  if (story) {
    const p22 = record('protocol.observed', 'protocolAdherence', `P22 head selected: ${story}`, ['P22', story]);
    steps.push({ step: 'record P22', ok: p22.ok });
  }

  const pkg = loadJson(join(ROOT, 'package.json'));
  if (pkg?.scripts?.['ops:check']) {
    const ops = runPkgScript('ops:check');
    const ci = record(
      ops.ok ? 'ci.finding' : 'gate.fail',
      ops.ok ? 'ciInsights' : 'flags',
      `ops:check exit ${ops.status}`,
      ['ops:check'],
    );
    steps.push({ step: 'ops:check', ok: ops.ok, recorded: ci.ok });
    if (ops.ok) {
      const p33 = record('protocol.observed', 'protocolAdherence', 'P33 governance spine ops:check pass', ['P33']);
      steps.push({ step: 'record P33', ok: p33.ok });
    }
  }

  if (pkg?.scripts?.['agent:conduct:check']) {
    const conduct = runPkgScript('agent:conduct:check');
    const rec = record(
      conduct.ok ? 'protocol.observed' : 'protocol.ignored',
      'protocolAdherence',
      `agent:conduct:check exit ${conduct.status}`,
      ['P26', 'P27', 'P28'],
    );
    steps.push({ step: 'agent:conduct:check', ok: conduct.ok, recorded: rec.ok });
  }

  const payload = { ok: compliance.ok, repo: 'fabric-os', steps };
  if (JSON_OUT) console.log(JSON.stringify(payload, null, 2));
  else if (!QUIET) {
    console.log('session:post-start', compliance.ok ? 'OK' : 'FAILED');
    for (const s of steps) console.log(`  ${s.ok ? '✓' : '✗'} ${s.step}`);
  }

  process.exit(compliance.ok ? 0 : 1);
}

main();
