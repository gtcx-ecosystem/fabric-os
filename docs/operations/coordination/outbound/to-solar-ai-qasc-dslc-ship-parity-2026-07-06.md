---
title: 'Outbound — solar-ai QASC/DSLC/SHIP parity remediation'
status: current
date: 2026-07-06
from: fabric-os
to: solar-ai
story: FABRIC-QASC-DSLC-SHIP-FLEET-PARITY-001
authorityClass: R
protocol: P24
owner: solar-ai
document_type: coordination-handoff
tier: operating
tags: [fabric-os, solar-ai, qasc, dslc, ship, fleet-parity, remediation]
review_cycle: on-change
---

# Outbound — solar-ai QASC/DSLC/SHIP parity remediation

Fabric's canonical parity witness classifies `solar-ai` as `gap`.

## Missing local parity surface

- Scripts: none
- Specs: none
- Witnesses: none
- SHIP witness any-of: none

## Delegated route gap

- Delegation pins present: none
- Delegated protocols still missing script+witness: none

## Required remediation

- Local route: add repo-local `qasc:check`, `dslc:check`, and `ship:check` scripts with specs and latest witnesses.
- Delegated route: first produce a semantically valid QASC `complete` 100/100 + SIGNAL L5 witness, then run `pnpm qasc:dslc:ship:delegate:write -- --repo solar-ai` from `fabric-os`.
- Delegated witnesses count only when QASC is `complete` at 100/L5, DSLC is `ready` at 100/100, and SHIP is `ready` at 100/100.
- Exempt route: request a Fabric contract exemption with reason, owner, review date, and impact.

Canonical Fabric witness: `audit/evidence/qasc-dslc-ship-fleet-parity-latest.json`.
Current strict parity: 3/7 repos at parity; 4 gaps.
