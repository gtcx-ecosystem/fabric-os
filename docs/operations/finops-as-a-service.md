---
title: 'FinOps — financial operations (CORE)'
status: current
date: 2026-06-15
owner: fabric-os
tier: operating
tags: ['runbook', 'documentation', 'finops', 'core']
review_cycle: on-change
document_type: runbook
initiative: INIT-GTCX-SERVICE-FABRIC
protocol: P48
---

# FinOps — financial operations (CORE)

> **Ops lane:** **FinOps** · **Extends:** InfraOps · **Owner:** fabric-os

**Machine spec:** `pm/spec/finops-as-a-service.json`  
**Friction register (bridge):** `bridge-os/pm/spec/finops-friction-register.json`  
**Policy SoR:** `bridge-os/pm/spec/environment-cost-policy.json` · `bridge-os/pm/spec/aws-cost-governance.json`

## Owns

- AWS cost audit harness + Terraform cost-profile wiring
- Lane-attributed spend rollups (cloud, token, SaaS)
- Fleet FinOps witness for ops-lanes-100 scorecard

## Does not own

- RevOps pricing strategy → **bridge-os** (fabric hosts checks only for RevOps register)
- Product margin narratives → **product repos** + bridge program office

## Operator entry

```bash
pnpm finops:check:write
pnpm infra:cost:audit:write
baseline cost-stats --json
```

**CORE module:** [core.md](./core-ops/batch-a/core.md#finops-extends-infraops)

## Harness gates

| Gate | Path |
| ---- | ---- |
| Spec | `pm/spec/finops-as-a-service.json` |
| Infra audit | `platform/scripts/cost/run-infra-cost-audit.mjs` |
| FinOps rollup | `platform/scripts/finops-check.mjs` |
| Local witness | `audit/evidence/finops-check-latest.json` |
| Fleet witness | `bridge-os/pm/ci/ops-lanes-100/finops-fleet-latest.json` |
