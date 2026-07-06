---
title: ADR — Domain fabric split (fleet patterns vs domain applied maps)
status: accepted
date: 2026-07-06
owner: fabric-os
document_type: adr
tier: architecture
initiative: INIT-DOMAIN-AGILE-PORTFOLIO
relatedTicket: agile-os/docs/operations/coordination/outbound/to-fabric-os-domain-portfolio-planning-2026-07-06.md
tags: ['architecture', 'adr', 'domain-fabric', 'protocol-24']
review_cycle: quarterly
---

# ADR — Domain fabric split

## Context

fabric-os historically mixed **fleet-wide IaC patterns** with **applied infra topology** for many repos in one place. That caused:

- Flat enumeration of 10+ repos in scripts and deploy reports
- markets pilot releases (`REL-GOLDEN-V1`) hosted in fabric-os regressing **fleet** sprint authority
- Member repos re-mapping sibling clusters, state lanes, and staging URLs

Operator constraint (2026-07-06): fabric-os supplies **patterns and modules**; each vertical domain holds **applied architecture** for its members only.

## Decision

Split fabric responsibility into two tiers:

| Tier                    | Owner                     | Holds                                                                                         | Does not hold                                       |
| ----------------------- | ------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| **Fleet fabric**        | `fabric-os`               | Reusable Terraform/modules, SHIP/DSLC contracts, golden-path _patterns_, domain infra schema  | Live cluster maps for trade/markets/cloud verticals |
| **Domain fabric slice** | `gtcx.{vertical}/domain/` | `infra-architecture.json`, `shared-resources.json`, deploy waves, domain infra health witness | Module source code (consume fabric-os pins)         |

Normative schema: `machine/spec/domain-infra-architecture-schema.json`  
Consumption runbook: `docs/operations/runbooks/domain-infra-consumption.md`

## Ship syndication

| Release               | Domain scope          | Host repo                   | Counts against host ship ledger    |
| --------------------- | --------------------- | --------------------------- | ---------------------------------- |
| `REL-FABRIC-DSLC-001` | `gtcx.infrastructure` | fabric-os                   | yes (protocol closeout)            |
| `REL-INFRA-SPINE-V1`  | `gtcx.infrastructure` | fabric-os                   | yes (domain spine golden path)     |
| `REL-GOLDEN-V1`       | `gtcx.markets`        | fabric-os (pattern library) | **no** — markets domain pilot only |

Registry: `machine/spec/domain-ship-syndication-registry.json`

Fleet sprint authority and ship-readiness audits **must ignore** domain-scoped releases where `countsAgainstHostRepoShipState: false`.

## Script policy

- **Forbidden:** loops over flat repo name arrays spanning multiple verticals without `domain/manifest.json` filter
- **Required:** resolve members via `../../gtcx.{vertical}/domain/manifest.json` or domain pin on release manifest
- **Audit:** `platform/scripts/domain-membership-filter.mjs` — shared helper for membership resolution

## Consequences

- Positive: infrastructure domain can ship spine infra without markets pilot blockers
- Positive: markets domain owns applied maps under `gtcx.markets/domain/`
- Negative: one-time migration of fleet-wide deploy reports to domain-scoped waves
- Follow-up: agile-os `run-fleet-ship-readiness-audit.mjs` domain witness filter (coordinated)

## References

- `agile-os/machine/spec/domain-agile-portfolio-protocol.json`
- `gtcx.infrastructure/domain/manifest.json`
- `gtcx.infrastructure/domain/machine/spec/infra-architecture.json`
