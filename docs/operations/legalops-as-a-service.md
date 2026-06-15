---
title: 'LegalOps — legal operations (CORE)'
status: current
date: 2026-06-15
owner: fabric-os
tier: operating
tags: ['runbook', 'documentation', 'legalops', 'core']
review_cycle: on-change
document_type: runbook
initiative: INIT-GTCX-SERVICE-FABRIC
protocol: P45-LEGAL-AS-A-SERVICE
opsLane: LegalOps
---

# LegalOps — legal operations (CORE)

> **Ops lane:** **LegalOps** · **Programme owner:** agile-os · **Execution owner:** fabric-os

**Machine spec:** `pm/spec/legalops-as-a-service.json`  
**Friction SoR:** `pm/legal-friction-register.json`  
**Sovereign crosswalk:** `pm/sovereign-approval-register.json`  
**Fleet protocol:** `bridge-os/pm/spec/ecosystem-legal-program-protocol.json`

## Owns

- P45 legal friction register depth (witness paths, sovereign crosswalk, harness metadata)
- `ops/legal/manifest.json` — product consumption SoR (P44)
- Fabric harness: `legal:friction:check` + `legalops:check`
- Parallel-lane messaging — legal gates never product P22 Next work item

## Does not own

- Human-gates manifest canon → **canon-os**
- Sprint ceremony / programme office → **agile-os**
- SECAS operational security → **SecOps** (fabric `security-friction-register`)

## Operator entry

```bash
pnpm legalops:check:write
pnpm legal:friction:check:write
pnpm --dir ../bridge-os ecosystem:legal-program:check:write
pnpm --dir ../agile-os legalops:program:check:write
```

## Lane status (2026-06-15)

| Item              | Status                              |
| ----------------- | ----------------------------------- |
| LEGAL-PROGRAM-01  | closed — register parity with SECAS |
| LEGAL-EXT-INF-002 | closed — sovereign approved         |
| LEGAL-SOC2-01     | closed — MSA approved               |
| LEGAL-PARALLEL-01 | closed — forbiddenInProductP22      |

Class S vendor calendar gates remain **parallel only** (`blocksIR: false`).
