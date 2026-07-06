---
title: 'scorecard — agents/'
status: current
date: 2026-07-06
owner: fabric-os
document_type: folder-spec
tier: operating
tags: ['documentation', 'multi-pillar', 'fractal-mpr']
review_cycle: on-change
---

# Pillar scorecard — `agents/`

**Read-only rollup** — scores come from published MPR witnesses, not manual entry.

- Policy: [`machine/spec/docs-fractal-mpr-policy.json`](machine/spec/docs-fractal-mpr-policy.json)
- Pack: [`machine/spec/agents-pack.json`](machine/spec/agents-pack.json#pillarContract)
- **Layer witness (SoR):** [`audit/evidence/mpr-agents-layer-latest.json`](audit/evidence/mpr-agents-layer-latest.json)

**Composite target:** **85/100** per profile at layer audit order.

| Pillar               | Role      | Artifacts     | Gate               | Target |
| -------------------- | --------- | ------------- | ------------------ | ------ |
| compliance           | primary   | pack contract | MPR witness rollup | 85     |
| technicalExcellence  | secondary | pack contract | MPR witness rollup | 85     |
| craft                | secondary | pack contract | MPR witness rollup | 85     |
| worldClass           | secondary | pack contract | MPR witness rollup | 85     |
| trustAndSafety       | secondary | pack contract | MPR witness rollup | 85     |
| creativityInnovation | N/A       | pack contract | MPR witness rollup | 85     |
| commercialValue      | secondary | pack contract | MPR witness rollup | 85     |
| defensiveMoat        | secondary | pack contract | MPR witness rollup | 85     |
| agenticEmpowerment   | primary   | pack contract | MPR witness rollup | 85     |
| ecosystemIntegration | primary   | pack contract | MPR witness rollup | 85     |
| ipMagic              | N/A       | pack contract | MPR witness rollup | 85     |

## Fractal rollup

| Scope | Witness                                       |
| ----- | --------------------------------------------- |
| Layer | `audit/evidence/mpr-agents-layer-latest.json` |
| Repo  | `audit/evidence/five-pillar-latest.json`      |
