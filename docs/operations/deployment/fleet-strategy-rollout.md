---
title: 'Fleet deployment-strategy rollout (per-repo self-heal)'
status: active
date: 2026-07-04
owner: fabric-os
document_type: runbook
tier: operating
tags: [deployment, fleet, rollout, agent-surfaces, ci]
review_cycle: on-change
---

# Fleet deployment-strategy rollout (per-repo self-heal)

**Goal:** every GTCX repo auto-loads the deployment strategy into its agent surfaces, so an agent working in any repo cannot forget the infra/deployment doctrine. Coverage is measured by `pnpm deployment:fleet:surface-sync` and floored (no-regression) in fabric-os CI at `--min 20`.

**Why per-repo, not a central batch:** sibling repos usually have uncommitted WIP and auto-staging pre-commit hooks. A cross-repo batch from fabric-os entangles unrelated work into the commit (observed 2026-07-04). Roll out per repo, only when that repo's tree is clean.

## Steps (run inside the target repo, clean working tree)

```bash
# 1. confirm a clean tree
git status --porcelain            # must be empty

# 2. apply the strategy partial + register in agent-sync + regenerate surfaces
node ../fabric-os/platform/scripts/rollout-deployment-strategy.mjs --apply --repo "$(basename "$PWD")"

# 3. commit (only your agent-surface files will be present — tree was clean)
git add -A
git commit -m "docs(agents): auto-load deployment strategy into agent surfaces"
```

Then, from fabric-os, confirm coverage rose:

```bash
pnpm deployment:fleet:surface-sync        # <repo> should flip to OK
```

## Repo tiers (from the fleet matrix)

- **full** — has `.agent/targets.json` + `agent:sync`: the command above works end-to-end.
- **partial-only** (`agile-os`, `ecosystem-os`, `gtcx-os`, `venture-os`) — has `.agent/` but no `targets.json`/sync: bootstrap agent-sync first, then roll out.
- **no-agent-infra** (`ledger-os`, `inspection-os`) — no `.agent/` dir: bootstrap the agent-sync scaffold first.
- **self-owned** (`fabric-os`) — carries a richer hand-authored partial; the rollout skips it. Its own surfaces are gated by `deployment:surface-sync:check`.

## Enforcement

- `deployment:fleet:surface-sync` — reports per-repo coverage (report-only).
- `deployment:fleet:surface-sync:ci` — `--min 20 --write`, wired into `validate-all.mjs`: fails fabric-os CI if coverage regresses below the floor. **Ratchet the floor up as repos are rolled out.**
- `deployment:fleet:surface-sync:strict` — requires 100%; becomes the hard gate once every repo is covered.
