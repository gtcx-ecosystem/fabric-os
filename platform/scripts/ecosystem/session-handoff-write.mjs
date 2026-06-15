#!/usr/bin/env node
/**
 * session:handoff:write — durable hand-off for the next agent (fabric-os).
 *
 * Protocol: canon-os/docs/governance/protocols/49-session-handoff-archive/protocol.md
 *
 * Usage:
 *   node platform/scripts/ecosystem/session-handoff-write.mjs [--write]
 *   node platform/scripts/ecosystem/session-handoff-write.mjs --write --transcript <path> [--session-id <uuid>]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const WRITE = process.argv.includes('--write');
const txIdx = process.argv.indexOf('--transcript');
const TRANSCRIPT = txIdx >= 0 ? resolve(process.argv[txIdx + 1]) : null;
const sidIdx = process.argv.indexOf('--session-id');
const SESSION_ID =
  sidIdx >= 0 ? process.argv[sidIdx + 1] : TRANSCRIPT ? basename(dirname(TRANSCRIPT)).slice(0, 8) : null;

const SESSIONS_DIR = join(ROOT, 'sessions');
const HANDOFF_DIR = join(SESSIONS_DIR, 'handoffs');
const CI_DIR = join(SESSIONS_DIR, 'ci');
const WITNESS_PATH = join(CI_DIR, 'session-handoff-latest.json');

function isoDate() {
  return new Date().toISOString().slice(0, 10);
}

function readJson(p) {
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function run(cmd, cwd = ROOT) {
  try {
    const out = spawnSync(cmd, { shell: true, cwd, encoding: 'utf8' });
    return { ok: out.status === 0, out: `${out.stdout ?? ''}${out.stderr ?? ''}`.trim() };
  } catch (e) {
    return { ok: false, out: String(e.message ?? e) };
  }
}

function runNextWork() {
  const r = spawnSync('pnpm', ['agent:next-work', '--json'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  if (r.status !== 0 || !r.stdout) return null;
  const start = r.stdout.indexOf('{');
  if (start < 0) return null;
  try {
    return JSON.parse(r.stdout.slice(start));
  } catch {
    return null;
  }
}

function runOpenItems() {
  const script = join(ROOT, '../baseline-os/platform/scripts/agent/session-open-items.mjs');
  const args = ['node', `"${script}"`, '--repo', `"${ROOT}"`, '--json'];
  if (TRANSCRIPT) args.push('--transcript', `"${TRANSCRIPT}"`);
  const r = spawnSync(args.join(' '), { shell: true, cwd: ROOT, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  if (r.status !== 0 || !r.stdout) return readJson(join(ROOT, 'pm/ci/session-open-items-latest.json'));
  const start = r.stdout.indexOf('{');
  if (start < 0) return null;
  try {
    return JSON.parse(r.stdout.slice(start));
  } catch {
    return null;
  }
}

function gitSummary() {
  const branch = run('git rev-parse --abbrev-ref HEAD');
  const recent = run('git log --oneline -8');
  const dirty = run('git status --short');
  return {
    branch: branch.ok ? branch.out : 'unknown',
    recent: recent.ok ? recent.out.split('\n').filter(Boolean) : [],
    dirty: dirty.ok ? dirty.out.split('\n').filter(Boolean) : [],
  };
}

function sanitizeFilename(s) {
  return s.replace(/[^a-z0-9-]/gi, '-').replace(/-+/g, '-').toLowerCase();
}

function ensureSessionsTree() {
  for (const d of ['archive', 'handoffs', 'transcripts', 'ci', 'retrospectives']) {
    mkdirSync(join(SESSIONS_DIR, d), { recursive: true });
  }
}

function renderHandoff({ bind, openItems, nextWork, git, sessionId }) {
  const story = bind?.storyId ?? nextWork?.next?.storyId ?? nextWork?.nextWorkItem?.id ?? 'UNKNOWN';
  const date = isoDate();
  const title = `Hand-off — ${story}${sessionId ? ` — ${sessionId}` : ''} — ${date}`;

  const accomplished = (openItems?.completed ?? [])
    .slice(0, 25)
    .map((c) => `- ${c.kind}: ${c.detail}`)
    .join('\n');

  const items = (openItems?.openItems ?? [])
    .slice(0, 20)
    .map((i) => {
      const blocked = i.blockedUntil ? ` (blocked until ${i.blockedUntil})` : '';
      return `- **${(i.type ?? 'item').toUpperCase()}** \`${i.id ?? '—'}\` — ${(i.title ?? '').slice(0, 120)} — owner: ${i.owner ?? '—'}${blocked}`;
    })
    .join('\n');

  const transcript = (openItems?.transcript?.userQueries ?? [])
    .slice(-10)
    .map((q) => `> ${q.replace(/\n+/g, ' ').slice(0, 200)}`)
    .join('\n\n');

  const next = nextWork?.nextWorkItem ?? nextWork?.next ?? null;
  const sessionComplete = openItems?.closureBar?.sessionComplete === true;

  return `---
title: '${title}'
status: current
date: '${date}'
repo: 'fabric-os'
story: '${story}'
sessionId: '${sessionId ?? '—'}'
transcript: '${TRANSCRIPT ?? '—'}'
persona: '${bind?.productTeam?.primary ?? 'platform-architect'}'
frame: '${bind?.productTeam?.frame ?? 'development'}'
handoffSchema: 'gtcx://bridge-os/session-handoff/v1'
sessionComplete: ${sessionComplete}
interrupted: true
---

# ${title}

## Session identity

| Field | Value |
| --- | --- |
| Story | \`${story}\` |
| Session ID | \`${sessionId ?? '—'}\` |
| Transcript | \`${TRANSCRIPT ?? 'discover-transcript'}\` |
| Owner | fabric-os |
| Persona | ${bind?.productTeam?.primary ?? 'platform-architect'} — ${bind?.productTeam?.frame ?? 'development'} frame |
| Closure | **${sessionComplete ? 'COMPLETE' : 'INCOMPLETE'}** (interrupted session) |

## Git state

- **Branch:** ${git.branch}
- **Dirty files:** ${git.dirty.length}

### Recent commits

${git.recent.map((c) => `- ${c}`).join('\n') || '_none_'}

## Accomplished

${accomplished || '_No completed items recorded._'}

## Current P22 head

${next ? `\`${next.id ?? next.storyId}\` — ${next.title ?? '—'}` : '_Run pnpm agent:next-work._'}

## Open items / blockers

${items || '_No open items recorded._'}

## Transcript excerpts (last 10 operator turns)

${transcript || '_No transcript excerpts._'}

## Evidence index

- \`sessions/ci/session-handoff-latest.json\`
- \`pm/ci/session-open-items-latest.json\`
- \`.baseline/session/story-persona-bind-latest.json\`
${TRANSCRIPT ? `- \`sessions/transcripts/${sessionId ?? 'index'}.json\`` : ''}

## Next actions for the receiving agent

1. Run \`pnpm agent:next-work\` to confirm P22 head.
2. Read this hand-off and the bound persona doc.
3. Resume \`${story}\` — treat vendor gates as parallel (\`blocksIR: false\`).
`;
}

function main() {
  const bind = readJson(join(ROOT, '.baseline/session/story-persona-bind-latest.json'));
  const openItems = runOpenItems();
  const nextWork = runNextWork();
  const git = gitSummary();

  const story = bind?.storyId ?? nextWork?.next?.storyId ?? nextWork?.nextWorkItem?.id ?? 'session';
  const date = isoDate();
  const suffix = SESSION_ID ? `-${SESSION_ID}` : '';
  const filename = `handoff-${sanitizeFilename(story)}${suffix}-${date}.md`;
  const handoffPath = join(HANDOFF_DIR, filename);

  const markdown = renderHandoff({ bind, openItems, nextWork, git, sessionId: SESSION_ID });

  const payload = {
    schema: 'gtcx://bridge-os/session-handoff/v1',
    at: new Date().toISOString(),
    repo: 'fabric-os',
    story,
    sessionId: SESSION_ID,
    transcript: TRANSCRIPT,
    persona: bind?.productTeam?.primary ?? 'platform-architect',
    frame: bind?.productTeam?.frame ?? 'development',
    handoffPath: `sessions/handoffs/${filename}`,
    sessionComplete: openItems?.closureBar?.sessionComplete === true,
    interrupted: true,
    nextWorkItem: nextWork?.nextWorkItem ?? nextWork?.next ?? null,
    git,
  };

  if (WRITE) {
    ensureSessionsTree();
    writeFileSync(handoffPath, `${markdown}\n`);
    writeFileSync(WITNESS_PATH, `${JSON.stringify(payload, null, 2)}\n`);
    if (TRANSCRIPT && SESSION_ID) {
      const txWitness = join(SESSIONS_DIR, 'transcripts', `${SESSION_ID}.json`);
      writeFileSync(
        txWitness,
        `${JSON.stringify(
          {
            schema: 'gtcx://fabric-os/session-transcript-index/v1',
            sessionId: SESSION_ID,
            transcriptPath: TRANSCRIPT,
            handoffPath: payload.handoffPath,
            story,
            at: payload.at,
          },
          null,
          2,
        )}\n`,
      );
    }
    if (openItems && TRANSCRIPT) {
      const perSession = join(ROOT, 'pm/ci', `session-open-items-${SESSION_ID}.json`);
      writeFileSync(perSession, `${JSON.stringify(openItems, null, 2)}\n`);
    }
    console.log(`wrote ${handoffPath}`);
    console.log(`witness ${WITNESS_PATH}`);
    if (TRANSCRIPT) console.log(`transcript-index sessions/transcripts/${SESSION_ID}.json`);
  } else {
    console.log(markdown);
    console.log('\n---\nDry run. Use --write to persist.');
  }
}

main();
