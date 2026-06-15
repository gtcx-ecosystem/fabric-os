---
title: 'Outbound — baseline start Phase B P22 opaque failure (fabric-os)'
status: current
date: 2026-06-15
owner: fabric-os
from: fabric-os
to: baseline-os
protocol: P24
priority: P1
bugId: BASELINE-START-P22-001
authority_class: R
---

# Outbound — baseline start Phase B P22 opaque failure

**Reporter:** fabric-os agent session · **Owner fix:** baseline-os (`run-repo-session.mjs`, `repo-session-core.mjs`, `session.ts`)  
**Hub inbound:** `baseline-os/workstream/coordination/inbound/from-fabric-os-baseline-start-p22-fail-2026-06-15.md`

## Symptom

`baseline start` completes repo gates but **P22 / roadmap section shows opaque failure**:

```text
Command failed: node ".../baseline-os/platform/scripts/ecosystem/run-repo-session.mjs" --repo-path=".../fabric-os" --json
```

Direct P22 in the same repo **succeeds**:

```bash
cd fabric-os && pnpm agent:next-work --json   # exit 0 · ok: true · SECAS-S2-01
```

## Reproduction (P27)

```bash
# Fails — exit 1, generic error only
node baseline-os/platform/scripts/ecosystem/run-repo-session.mjs \
  --repo-path=fabric-os --json

# Fails — exit 1, rich JSON on stdout (not surfaced to caller)
cd fabric-os && node ../baseline-os/platform/scripts/ecosystem/repo-session-core.mjs --json
```

**Observed:** `repo-session-core.mjs` prints full JSON (including `nextWork`, `sessionStartBlockedReason`) then `process.exit(1)` when `output.ok === false`. `run-repo-session.mjs` uses `execSync` and **discards stdout on non-zero exit**, returning only `Command failed: …`.

## Root cause chain

| Step | Component                                     | Behavior                                                                                                                                       |
| ---- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `repo-session-core.mjs`                       | Runs `agent-next-work.mjs` then `enforceSessionStartP22` (bridge-os)                                                                           |
| 2    | `finalizeOwnerP22` + `bindActiveStoryPersona` | Re-finalizes P22; binds active story `INIT-GTCX-INFRA-SECAS`; persona witness stale vs `security-engineer`                                     |
| 3    | Read gates                                    | `personaReadGateBlocked: true` — `persona switched (platform-architect → security-engineer)`; `constitutionReadGateBlocked: true` — no witness |
| 4    | `output.ok`                                   | `false` when any of `sessionStartBlocked`, `personaReadGateBlocked`, `constitutionReadGateBlocked`                                             |
| 5    | `run-repo-session.mjs` / `session.ts`         | `execSync` throw → **JSON payload lost** → dashboard shows generic "Command failed"                                                            |

**Note:** `pnpm agent:next-work --json` returns `ok: true` because it does not run the second `enforceSessionStartP22` pass or constitution gate that `repo-session-core` applies.

## Evidence snapshot (2026-06-15T12:44Z)

From `repo-session-core.mjs --json` (exit 1):

```json
{
  "ok": false,
  "nextWork": {
    "sessionStartBlocked": true,
    "sessionStartBlockedReason": "persona switched (platform-architect → security-engineer)",
    "blockedUntil": "pnpm persona:read-witness --write",
    "personaReadGateBlocked": true,
    "constitutionReadGateBlocked": true,
    "next": { "storyId": "SECAS-S2-01", "title": "fabric SECAS pen-test + vendor report ingest" }
  }
}
```

## Recommended fixes (baseline-os)

1. **`run-repo-session.mjs`** — On `execSync` failure, parse `err.stdout` for JSON; return `{ ok: false, ...parsed, exitCode }` instead of generic message.
2. **`session.ts` (`runRepoAgentSessionStart`)** — Same stdout recovery in catch block.
3. **`baseline start` dashboard** — When Phase B `ok: false`, render `sessionStartBlockedReason` / `blockedUntil` / `nextWork.next.storyId` (actionable) instead of "Command failed".
4. **`enforceSessionStartP22` ordering** — Re-run `attachPersonaReadGate` **after** `bindActiveStoryPersona`, or soft-fail witness gaps with human-readable Proceed Brief (do not lose P22 payload).
5. **Fleet rollout** — Wire `persona:read-witness` + `constitution:read-witness` into platform repos (`fabric-os` lacks both in `package.json`; witness commands reference bridge/baseline scripts only).

## fabric-os interim workaround

Until baseline-os ships fix:

```bash
pnpm agent:next-work --json    # P22 selection
pnpm session                   # or read .baseline/memory/session-last-start.json
```

## Class boundary

Read-gate witnesses are **Class R** once scripts exist in owner repo. Vendor ingest (`SECAS-S2-01-INGEST`) remains **Class A** parallel — not in scope for this bug.

## Trace

- `traceId` (fabric-os P22): `be72939e-7b0a-40f9-b9de-2938ab9eb2a7`
- Branch: `feature/secas-s2-01-vendor-prep`
