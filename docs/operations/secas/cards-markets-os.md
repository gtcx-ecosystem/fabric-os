---
title: 'SECAS card — markets-os'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: operating
tags: ['operations', 'secas', 'security', 'markets-os']
review_cycle: on-change
---

# markets-os — SECAS card

Security-as-a-Service routing card for markets-os.

## Source record

- Register: `machine/security-friction-register.json`
- Fleet risk linkage: `../bridge-os/machine/spec/fleet-risk-register.json#RISK-PRODUCT-001`
- Threat model location: `../markets-os/operations/security/threat-model.md`
- Gate: `pnpm fleet:risk:check`

## Scope

Fabric-os verifies fleet security routing and evidence discovery. Markets-os owns
product threat-model content and product release execution.
