---
title: 'CommOps — communications execution (canonical entry)'
status: current
date: 2026-06-15
owner: fabric-os
tier: operating
tags: ['runbook', 'documentation']
review_cycle: on-change
document_type: runbook
initiative: INIT-GTCX-SERVICE-FABRIC
---

# CommOps — communications execution

**Spec:** `pm/spec/commops-as-a-service.json`  
**Substrate contract:** `pm/commops-substrate-contract.json`  
**Friction SoR:** `pm/commops-friction-register.json`

Wave 1 scaffold on `feature/fabric-ops-w1` — shared provider SM paths + deliverability harness (`blocksIR: false`).

## Operator commands

```bash
pnpm commops:deliverability:check:write
pnpm commops:check:write
cat pm/commops-friction-register.json
```

## Forensic SoR

`audit/archive/2026-06-15/audit/ecosystem-revops-commops-forensic-2026-06-14.md`
