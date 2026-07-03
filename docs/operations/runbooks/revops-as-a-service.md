---
title: 'RevOps-as-a-Service'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: operating
tags: ['operations', 'revops', 'gtm']
review_cycle: on-change
---

# RevOps-as-a-Service

RevOps-as-a-Service centralizes GTM, revenue operations, and commercial friction
tracking for the fleet. Fabric-os owns the service execution surface and keeps
the operational register separate from product release gates.

## Source of record

- RevOps register: `machine/revops-friction-register.json`
- GTM register: `machine/gtm-friction-register.json`
- Gate: `pnpm revops:friction:check`
- Witness: `audit/evidence/revops-friction-check-latest.json`

## Operating rule

RevOps items can create launch-readiness evidence and handoffs, but they do not
block product code release unless a repo-local ship contract explicitly marks a
technical release dependency.
