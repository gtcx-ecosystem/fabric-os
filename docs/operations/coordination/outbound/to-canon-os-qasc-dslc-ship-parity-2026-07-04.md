---
title: 'Outbound — canon-os QASC/DSLC/SHIP parity remediation'
status: current
date: 2026-07-04
from: fabric-os
to: canon-os
story: FABRIC-QASC-DSLC-SHIP-FLEET-PARITY-001
authorityClass: R
protocol: P24
owner: canon-os
document_type: coordination-handoff
tier: operating
tags: [fabric-os, canon-os, qasc, dslc, ship, fleet-parity, remediation]
review_cycle: on-change
---

# Outbound — canon-os QASC/DSLC/SHIP parity remediation

Fabric's canonical parity witness classifies `canon-os` as `gap`.

## Missing local parity surface

- Scripts: qasc:check, dslc:check, ship:check
- Specs: machine/spec/qasc-protocol.json, machine/spec/dslc-protocol.json, machine/spec/release-readiness-benchmark.json
- Witnesses: machine/ci/qasc-protocol-latest.json, machine/ci/dslc-protocol-latest.json
- SHIP witness any-of: missing

## Delegated route gap

- Delegation pins present: machine/spec/aaas-audit-contract.pin.json, pm/spec/aaas-audit-contract.pin.json
- Delegated protocols still missing script+witness: qasc, dslc, ship

## Required remediation

- Local route: add repo-local `qasc:check`, `dslc:check`, and `ship:check` scripts with specs and latest witnesses.
- Delegated route: first produce a semantically valid QASC `complete` 100/100 + SIGNAL L5 witness, then run `pnpm qasc:dslc:ship:delegate:write -- --repo canon-os` from `fabric-os`.
- Delegated witnesses count only when QASC is `complete` at 100/L5, DSLC is `ready` at 100/100, and SHIP is `ready` at 100/100.
- Exempt route: request a Fabric contract exemption with reason, owner, review date, and impact.

Canonical Fabric witness: `audit/evidence/qasc-dslc-ship-fleet-parity-latest.json`.
Current strict parity: 17/21 repos at parity; 4 gaps.
