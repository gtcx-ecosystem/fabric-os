---
title: 'Fabric-os Ops operationalization design'
status: current
date: '2026-06-15'
owner: fabric-os
role: project-lead
tier: operating
review_cycle: weekly
tags: ['operations', 'workstream', 'ops-as-a-service', 'secas', 'backlog']
document_type: design
---

# Fabric-os Ops operationalization design

## Purpose

Turn the fabric-os operations function from a collection of runbooks, coordination docs and scattered backlog items into a **managed workstream**: every ops item has an owner, a lane, a blocker register, an acceptance witness, and a weekly status rhythm. The design also wires the highest-priority ops lane (SECAS) into executable checks so the plan becomes self-monitoring.

## Scope

In scope:

- All open work in `ops/pm/backlog.json` and `pm/roadmap/sprints/active.json`.
- Cross-repo XR work where fabric-os is owner or dependency (from `docs/operations/coordination/`).
- Fleet-wide obligations that touch fabric-os authority (`INIT-FIVE-PILLAR-FLEET-100`, `INIT-WORLD-CLASS-SECOPS`).
- Ops-as-a-Service lanes that need to move from documentation to executable status: SECAS, DaaS, AIOps.

Out of scope:

- Owning sibling-repo backlog items (we coordinate, they execute).
- Human-gated ceremonies such as `XR-401` / `XR-402` (we track, not unblock).
- Feature engineering owned by product lanes outside fabric-os.

## Current state

- `ops/pm/backlog.json` has 12+ open items and `backlogClear: false`.
- `workstream/sprints/current.md` is a placeholder with no goals or blockers.
- Cross-repo status lives in `docs/operations/coordination/cross-repo-sprint-workplan-2026-06.md` and `remaining-cross-repo-work-2026-06-03.md`; both are current but not linked to the machine backlog.
- Active P22 work is `SECAS-S4-04` (pen-test remediation track), blocked until vendor report post-2026-06-21.
- R6 documentation content truth for fabric-os is now green, but four sibling repos are still below bar and fleet abstraction checks fail.
- SECAS runbooks exist (`docs/operations/secas/`) but have no CI/witness automation yet.

## Target state

1. **Canonical ops backlog** — `ops/pm/backlog.json` is triaged: every open item has owner, lane, priority, status, blocker, acceptance, and next action.
2. **Active sprint plan** — `workstream/sprints/current.md` is the human-readable plan for the current 2-week horizon, derived from the backlog and cross-repo coordination.
3. **Status witness** — `audit/evidence/ops-status-latest.json` captures the daily/weekly snapshot of all ops work.
4. **Executable SECAS lane** — `pnpm ops:secas:check` runs SECAS runbook checks and writes `audit/evidence/ops-secas-latest.json`.
5. **Weekly rhythm** — every Monday the ops status witness is regenerated and the sprint plan is updated; P0 blockers are reported to `baseline-os`.

## Design

### Phase 0 — Triage the canonical backlog (owner: fabric-os project lead)

Iterate every open item in `ops/pm/backlog.json` and add the following fields if missing:

| Field        | Values                                                                            |
| ------------ | --------------------------------------------------------------------------------- |
| `lane`       | `secas`, `daas`, `aiops`, `cross-repo`, `fleet-hygiene`, `legalops`, `initiative` |
| `priority`   | `P0`, `P1`, `P2`                                                                  |
| `status`     | `open`, `ready`, `in_progress`, `blocked`, `deferred`, `done`                     |
| `owner`      | GitHub handle or role                                                             |
| `blockedBy`  | list of story IDs, human approvals, or external events                            |
| `acceptance` | one-sentence DoD                                                                  |
| `witness`    | path to evidence file that proves done                                            |
| `nextAction` | concrete next step and who does it                                                |

Triage rules:

- `SECAS-S4-04` remains `in_progress` / `blocked` by vendor report.
- Items waiting on a sibling repo move to `blocked` with the cross-repo ID.
- Items that are pure documentation hygiene move to `fleet-hygiene`.
- Items with no owner get a named role or are escalated to `baseline-os`.

After triage, set `backlogClear: true` and `updated` timestamp.

### Phase 1 — Active sprint plan (owner: fabric-os project lead)

Produce a real `workstream/sprints/current.md` for the current 2-week horizon (2026-06-15 → 2026-06-28) with:

- **Goals**: at most three, ordered by priority.
- **P0 blockers**: items that stop other work.
- **In-flight**: items actively being worked this sprint.
- **Ready**: items that can start if capacity frees up.
- **Witness**: link to `audit/evidence/ops-status-latest.json`.

The sprint plan is updated weekly or whenever a P0 status changes. It does **not** replace the product sprint SoR (`pm/roadmap/sprints/active.json`); it is the L2 programme view of operations work.

### Phase 2 — Status witness (owner: agent / CI)

Create `audit/evidence/ops-status-latest.json` with the following shape:

```json
{
  "$schema": "gtcx://audit/ops-status/v1",
  "repo": "fabric-os",
  "updated": "2026-06-15T00:00:00Z",
  "sprint": "SPR-2026-06-OPS",
  "lanes": {
    "secas": { "health": "blocked", "open": 2, "blocked": 1, "done": 1 },
    "daas": { "health": "healthy", "open": 0, "blocked": 0, "done": 4 },
    ...
  },
  "items": [
    {
      "id": "SECAS-S4-04",
      "lane": "secas",
      "priority": "P0",
      "status": "blocked",
      "blockedBy": ["vendor-report-post-2026-06-21"],
      "owner": "security-operator",
      "acceptance": "Pen-test findings mapped, remediated, and re-test witness committed",
      "witness": null
    }
  ],
  "blockers": [
    { "id": "SECAS-S4-04", "reason": "awaiting vendor report" }
  ]
}
```

The witness is regenerated by `pnpm ops:status:write` (new script) which reads `ops/pm/backlog.json`, `pm/roadmap/sprints/active.json`, and `docs/operations/coordination/` and produces the JSON file.

### Phase 3 — Executable SECAS lane (owner: fabric-os security-operator)

Convert SECAS runbooks into a check command:

```bash
pnpm ops:secas:check
```

This command evaluates:

- `docs/operations/secas/secas-s4-security-engineering-program.md` → required sections present and dates current.
- `docs/operations/secas/runbooks/` → each runbook has frontmatter, owner, and acceptance.
- `pm/secas-stories.json` → SECAS-S4-04 exists and status matches `ops/pm/backlog.json`.
- `audit/evidence/` → pen-test evidence files are present and not stale (>30 days).

Output: `audit/evidence/ops-secas-latest.json` with `ok`, `score100`, and `gaps`.

If SECAS check proves valuable, the same pattern is applied to DaaS (`pnpm ops:daas:check`) and AIOps (`pnpm ops:aiops:check`) in a follow-up sprint.

### Phase 4 — Weekly rhythm (owner: fabric-os project lead)

Every Monday:

1. Run `pnpm ops:status:write`.
2. Update `workstream/sprints/current.md` from the status witness.
3. If any P0 is `blocked` for >24h, run `pnpm ecosystem:repo:report-work --repo=fabric-os --item="<id> <reason>" --status=blocked` from `baseline-os`.
4. Append status delta to `docs/operations/coordination/cross-repo-agent-log.md`.

## Data flow

```
ops/pm/backlog.json (machine backlog)
  |
  v
ops:status:write --------------> audit/evidence/ops-status-latest.json
  ^                                      |
  |                                      v
cross-repo coordination docs    workstream/sprints/current.md
  |
  v
ops:secas:check ---------------> audit/evidence/ops-secas-latest.json
```

- `ops/pm/backlog.json` is the single machine-readable backlog.
- `workstream/sprints/current.md` is the human operating plan.
- `audit/evidence/ops-status-latest.json` is the machine witness.
- Cross-repo docs provide context but are not the source of truth for backlog state.

## Components

| Component             | Purpose                                                              | Output                                  |
| --------------------- | -------------------------------------------------------------------- | --------------------------------------- |
| Backlog triage script | Enforce schema on `ops/pm/backlog.json`                              | Updated backlog                         |
| `ops:status:write`    | Aggregate backlog + coordination + active sprint into status witness | `audit/evidence/ops-status-latest.json` |
| `ops:secas:check`     | Run SECAS runbook/witness checks                                     | `audit/evidence/ops-secas-latest.json`  |
| Sprint plan template  | Human-readable current sprint                                        | `workstream/sprints/current.md`         |
| Weekly status routine | Keep plan and witness fresh                                          | Updated docs + evidence                 |

## Error handling

- Missing backlog fields cause the triage script to emit warnings, not fail, so the backlog can be fixed incrementally.
- `ops:secas:check` exits non-zero only if required evidence is missing; stale dates or missing frontmatter produce warnings.
- Any P0 blocker without a `blockedBy` value is flagged as a data-quality issue.

## Testing

- Backlog schema validated by `pnpm ops:backlog:check`.
- Status witness round-trip: `pnpm ops:status:write && pnpm ops:status:check`.
- SECAS check tested against the current SECAS docs; expected score >80 before vendor report arrives.

## Risks and mitigations

| Risk                                   | Mitigation                                                                                                           |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Duplicating bridge-os sprint authority | Keep `pm/roadmap/sprints/active.json` as product SoR; `workstream/sprints/current.md` is L2 ops programme view only. |
| Backlog becomes stale                  | Weekly rhythm + `ops:status:write` tied to `pm:sync`.                                                                |
| Automation before process is stable    | Start with SECAS only; expand to DaaS/AIOps after one clean sprint.                                                  |
| Over-committing to sibling-repo work   | Track cross-repo items as `blocked` with external owner; do not claim execution.                                     |

## Success criteria

1. `ops/pm/backlog.json` has no items without `lane`, `owner`, `status`, `acceptance`, and `nextAction`.
2. `workstream/sprints/current.md` is a non-placeholder plan for 2026-06-15 → 2026-06-28.
3. `audit/evidence/ops-status-latest.json` exists and is regenerated by `pnpm ops:status:write`.
4. `pnpm ops:secas:check` runs and produces `audit/evidence/ops-secas-latest.json`.
5. Fleet R6 doc gaps for sibling repos are tracked in the backlog with owner repo and target date.

## Open questions

1. Should DaaS/AIOps checks be built in the same sprint as SECAS, or deferred to the next sprint?
2. Who is the named human owner for `BL-SOC2-01` and `INIT-EXEC-GAP`?
3. Does `baseline-os` have a preferred schema for ops-status evidence beyond the one proposed?

## Next step

Move to implementation planning (`writing-plans` skill) for the first slice: backlog triage + sprint plan + status witness.
