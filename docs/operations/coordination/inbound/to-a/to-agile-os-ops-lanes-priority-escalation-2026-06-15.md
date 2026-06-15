---
title: 'Outbound — Ops lanes Wave 1 priority escalation (fabric-os → agile-os)'
status: open
date: 2026-06-15
owner: fabric-os
tier: operating
tags: ['coordination', 'ops-lanes', 'legalops', 'hrops', 'gtm']
review_cycle: on-change
document_type: runbook
from: fabric-os
to: agile-os
ticket: XR-FABRIC-OPS-LANES-002
initiative: INIT-GTCX-SERVICE-FABRIC
protocol: P24
priority: P0
blocksIR: false
authorityClass: R
---

# Outbound: Ops lanes priority escalation → agile-os (LegalOps / HROps)

## Coordination handoff

| Field         | Value                                                                                  |
| ------------- | -------------------------------------------------------------------------------------- |
| **From repo** | fabric-os (witness + parallel-lane messaging)                                          |
| **To repo**   | agile-os (LegalOps register owner · HROps co-owner with bridge-os)                     |
| **Ticket**    | `XR-FABRIC-OPS-LANES-002`                                                              |
| **Plan SoR**  | `bridge-os/pm/spec/ops-lanes-100-plan.json` Wave 1                                     |
| **Sibling**   | `to-bridge-os-ops-lanes-priority-escalation-2026-06-15.md` (`XR-FABRIC-OPS-LANES-001`) |
| **blocksIR**  | `false`                                                                                |

---

## Why escalate now

**Ops lanes 100/100 plan** (bridge-os, 2026-06-15) assigns **Wave 1 P0** lanes that agile-os owns or co-owns:

| Lane         | Owner                | Maturity      | Wave |
| ------------ | -------------------- | ------------- | ---- |
| **LegalOps** | agile-os / canon-os  | registry only | 1    |
| **HROps**    | bridge-os + agile-os | spec scaffold | 1    |

fabric-os SECAS and RevOps register work continues in parallel (`blocksIR: false`). Legal/GTM formal adoption gates remain **agile-os programme** — not fabric P22 head — but **lane operationalization** is blocked until agile-os prioritizes Wave 1 deliverables.

---

## Context from fabric-os (not a blocker)

- **SECAS-S2-01** vendor window 2026-06-17..2026-06-21 — parallel Class A/S gates only.
- **RevOps** economics witnesses green on `feature/revlops-lane` — CRO office lane; does not substitute LegalOps DPA/LOI work.
- **EXT-INF-014** (DPA + pilot agreement) · **EXT-INF-015** (indemnified SLA) remain human/legal parallel — agile-os programme register.

---

## Requested actions (agile-os) — prioritize P0

### LegalOps (Wave 1 — primary owner)

1. Ship **`agile-os/pm/spec/legalops-as-a-service.json`** (or canon-os equivalent per plan) with harness pointer to `ecosystem:legal-program:check`.
2. Runbook **`docs/operations/legalops-as-a-service.md`** — vision/mission/goals + agentic team charter.
3. Friction register — open items for DPA, pilot agreement, indemnified SLA linked to EXT-INF-014/015 (Class S, `blocksIR: false`).
4. **P22 selection** — add LegalOps Wave 1 story to agile-os implement queue ahead of discretionary doc hygiene.

### HROps (Wave 1 — co-owner with bridge-os)

5. Complete persona roster + utilization witness per `bridge-os/pm/spec/hrops-workforce-registry.json` scaffold.
6. Coordinate with bridge-os on inbound ack for `XR-FABRIC-OPS-LANES-001` HROps deliverable split.

### Programme hygiene

7. **Inbound ack** — `agile-os/docs/operations/coordination/from-fabric-os-ops-lanes-priority-escalation-2026-06-15.md`
8. Register tickets **XR-FABRIC-OPS-LANES-002** in agile-os work register / GTM programme SoR.
9. **Do not** block fabric-os SECAS or RevOps implement queues — parallel lanes only.

---

## Acceptance (agile-os)

```bash
pnpm ecosystem:legal-program:check
# after spec lands:
pnpm ops:check
```

---

## Evidence links (fabric-os)

- RevOps friction clear: `fabric-os/pm/revops-friction-register.json`
- Ops lanes plan: `bridge-os/docs/operations/ops-lanes-100-plan-2026-06-15.md`
- Parallel gates protocol: `bridge-os/docs/operations/post-launch-external-gates-protocol.md`
