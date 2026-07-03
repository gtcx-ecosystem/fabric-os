---
title: 'SECAS card — terminal-os'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: operating
tags: ['operations', 'secas', 'security', 'terminal-os']
review_cycle: on-change
---

# terminal-os — SECAS card

Security-as-a-Service routing card for terminal-os.

## Source record

- Register: `machine/security-friction-register.json`
- Fleet risk linkage: `../bridge-os/machine/spec/fleet-risk-register.json#RISK-PRODUCT-002`
- Threat model location: `../terminal-os/operations/security/threat-model.md`
- Gate: `pnpm fleet:risk:check`

## Scope

Fabric-os verifies fleet security routing and evidence discovery. Terminal-os
owns product threat-model content and product release execution.
