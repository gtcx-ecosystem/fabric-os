---
title: 'SECAS card — fabric-os'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: operating
tags: ['operations', 'secas', 'security', 'fabric-os']
review_cycle: on-change
---

# fabric-os — SECAS card

Security-as-a-Service routing card for fabric-os.

## Source record

- Register: `machine/security-friction-register.json`
- Item: `SEC-PENTEST-01`
- Item: `SEC-CSIRT-01`
- Item: `SEC-SUPPLY-01`
- Item: `SEC-VULN-01`
- Item: `SEC-PTREM-01`
- Gate: `pnpm secas:cards:check`

## Scope

Fabric-os owns the security service fabric: CSIRT runbooks, supply-chain checks,
vulnerability cadence, pen-test ingest scaffolding, and remediation routing.
Vendor report execution remains an external post-launch evidence dependency.
