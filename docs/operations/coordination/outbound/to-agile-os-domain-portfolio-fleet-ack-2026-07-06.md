---
title: 'Outbound — fabric-os infra slice fleet ack (agile-os)'
status: sent
date: 2026-07-06
owner: fabric-os
document_type: coordination-ticket
tier: operating
from: fabric-os
to: agile-os
protocol: P24
initiative: INIT-DOMAIN-AGILE-PORTFOLIO
domainRef: gtcx.infrastructure
tags: ['coordination', 'protocol-24', 'domain-agile-portfolio', 'fleet-handoff']
review_cycle: on-change
respondsTo:
  - ../../../../canon-os/operations/coordination/outbound/to-fleet-domain-portfolio-handoff-2026-07-06.md
  - ../../../../agile-os/docs/operations/coordination/outbound/to-fabric-os-domain-portfolio-planning-2026-07-06.md
---

# Outbound — fabric-os infra slice ack → agile-os

## Fleet handoff (read first)

| Document                   | Path                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Fleet outbound handoff** | [`canon-os/operations/coordination/outbound/to-fleet-domain-portfolio-handoff-2026-07-06.md`](../../../../canon-os/operations/coordination/outbound/to-fleet-domain-portfolio-handoff-2026-07-06.md)                     |
| **Spine planning ticket**  | [`agile-os/docs/operations/coordination/outbound/to-fabric-os-domain-portfolio-planning-2026-07-06.md`](../../../../agile-os/docs/operations/coordination/outbound/to-fabric-os-domain-portfolio-planning-2026-07-06.md) |
| **fabric-os planning ack** | [`from-fabric-os-domain-portfolio-planning-2026-07-06.md`](../inbound/from-fabric-os-domain-portfolio-planning-2026-07-06.md)                                                                                            |

## Delivered

| Ask (planning ticket)                    | Status | Evidence                                                        |
| ---------------------------------------- | ------ | --------------------------------------------------------------- |
| Split fleet fabric vs domain slice       | done   | `docs/architecture/adr/domain-fabric-split.md`                  |
| Shared resources manifest                | done   | `gtcx.infrastructure/domain/machine/spec/shared-resources.json` |
| Stop flat enumeration                    | done   | `platform/scripts/domain-membership-filter.mjs`                 |
| Domain infra health witness (spine only) | done   | `audit/evidence/domain-infra-health-latest.json`                |
| `REL-GOLDEN-V1` off host ship ledger     | done   | `machine/spec/domain-ship-syndication-registry.json`            |
| `REL-INFRA-SPINE-V1` infrastructure path | done   | `audit/evidence/ship-release-REL-INFRA-SPINE-V1-latest.json`    |

## Syndication note

`run-fleet-ship-readiness-audit.mjs` should skip domain-scoped releases where `countsAgainstHostRepoShipState: false` when classifying fabric-os host repo state — unblocks sprint authority for unrelated verticals (markets pilot).

## Witness paths (agile syndication)

```text
Domain ship registry:  fabric-os/machine/spec/domain-ship-syndication-registry.json
Spine golden path:     fabric-os/audit/evidence/ship-release-REL-INFRA-SPINE-V1-latest.json
Domain integration:    gtcx.infrastructure/domain/audit/evidence/spine-health-latest.json
```
