---
title: 'StratOps-as-a-Service'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: operating
tags: ['operations', 'stratops', 'strategy']
review_cycle: on-change
---

# StratOps-as-a-Service

StratOps-as-a-Service centralizes strategy registry checks, north-star alignment,
programme lane mapping, and strategic pillar coverage for the fleet.

## Source of record

- Strategy registry: `../bridge-os/machine/spec/stratops-strategy-registry.json`
- Friction register: `../bridge-os/machine/spec/stratops-friction-register.json`
- Fleet goals: `../bridge-os/machine/spec/ecosystem-fleet-goals-registry.json`
- Gate: `pnpm stratops:strategy:check`
- Witness: `audit/evidence/stratops-strategy-check-latest.json`

## Operating rule

StratOps work informs sequencing, investment, and readiness posture. Product
release gates remain repo-local unless a strategy item is explicitly bound to a
technical ship contract.
