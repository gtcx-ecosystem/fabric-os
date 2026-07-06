---
title: 'Share routing — Domain portfolio handoff (fabric-os)'
status: current
date: 2026-07-06
owner: fabric-os
initiative: INIT-DOMAIN-AGILE-PORTFOLIO
domainRef: gtcx.infrastructure
document_type: coordination-routing
tier: operating
tags: ['coordination', 'protocol-24', 'domain-agile-portfolio', 'fleet-handoff']
review_cycle: on-change
---

# What to share where — fabric-os (infra slice)

Operator entry for **fabric-os** sessions under `INIT-DOMAIN-AGILE-PORTFOLIO`. fabric-os is **not** a domain lead — bridge-os leads `gtcx.infrastructure`; fabric-os owns the **infra slice** (patterns, modules, domain applied-map consumption).

---

## Document → audience

| Document                   | Share with                                                   | Path                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Fleet outbound handoff** | bridge-os, agile-os, fabric-os, gtcx-os, markets-os          | [`canon-os/operations/coordination/outbound/to-fleet-domain-portfolio-handoff-2026-07-06.md`](../../../../canon-os/operations/coordination/outbound/to-fleet-domain-portfolio-handoff-2026-07-06.md)                     |
| **Handoff notes**          | Same five + canon P0 wiring                                  | [`canon-os/docs/operations/coordination/handoffs/domain-portfolio-handoff-notes-2026-07-06.md`](../../../../canon-os/docs/operations/coordination/handoffs/domain-portfolio-handoff-notes-2026-07-06.md)                 |
| **Ack template**           | bridge-os, gtcx-os, markets-os (file acks **into canon-os**) | [`canon-os/docs/operations/coordination/inbound/TEMPLATE-from-domain-domain-ack.md`](../../../../canon-os/docs/operations/coordination/inbound/TEMPLATE-from-domain-domain-ack.md)                                       |
| **Canon delivery ack**     | agile-os closes outbound to canon                            | [`canon-os/docs/operations/coordination/inbound/from-canon-os-domain-portfolio-planning-2026-07-06.md`](../../../../canon-os/docs/operations/coordination/inbound/from-canon-os-domain-portfolio-planning-2026-07-06.md) |
| **Fleet share index**      | All fleet                                                    | [`agile-os/docs/operations/coordination/handoffs/domain-portfolio-share-routing-2026-07-06.md`](../../../../agile-os/docs/operations/coordination/handoffs/domain-portfolio-share-routing-2026-07-06.md)                 |
| **Agile-os fleet index**   | bridge-os, agile-os, fabric-os                               | [`agile-os/docs/operations/coordination/outbound/to-fleet-domain-portfolio-handoff-2026-07-06.md`](../../../../agile-os/docs/operations/coordination/outbound/to-fleet-domain-portfolio-handoff-2026-07-06.md)           |

**Practical minimum for fabric-os:** read fleet outbound handoff (infra slice rows) + spine planning ticket below. Do **not** send ack template to fabric-os — domain leads file those into canon-os.

---

## fabric-os action rows (fleet handoff)

| Priority | Action                                                       | Status   | Evidence                                                                                                     |
| -------- | ------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------ |
| P1       | Stop sole fleet-wide repo infra enumeration                  | **done** | `platform/scripts/domain-membership-filter.mjs`; `qasc-dslc-ship-fleet-parity.mjs --domain`                  |
| P1       | ADR — fleet fabric vs domain applied map                     | **done** | `docs/architecture/adr/domain-fabric-split.md`                                                               |
| P1       | Domain infra schema + consumption runbook                    | **done** | `machine/spec/domain-infra-architecture-schema.json`; `docs/operations/runbooks/domain-infra-consumption.md` |
| P2       | Contribute `shared-resources.json` under gtcx.infrastructure | **done** | `gtcx.infrastructure/domain/machine/spec/shared-resources.json`                                              |
| P2       | Ship syndication — markets golden path off host ledger       | **done** | `machine/spec/domain-ship-syndication-registry.json` (`REL-GOLDEN-V1` → gtcx.markets)                        |
| P2       | Infrastructure spine golden path                             | **done** | `REL-INFRA-SPINE-V1` · `audit/evidence/ship-release-REL-INFRA-SPINE-V1-latest.json`                          |

**Inbound ack (fleet handoff receipt):** [`inbound/from-fabric-os-domain-portfolio-fleet-handoff-2026-07-06.md`](../inbound/from-fabric-os-domain-portfolio-fleet-handoff-2026-07-06.md)

**Spine planning ack (agile-os):** [`inbound/from-fabric-os-domain-portfolio-planning-2026-07-06.md`](../inbound/from-fabric-os-domain-portfolio-planning-2026-07-06.md)

---

## Paste block — bridge-os

```text
Initiative: INIT-DOMAIN-AGILE-PORTFOLIO
Read: canon-os/operations/coordination/outbound/to-fleet-domain-portfolio-handoff-2026-07-06.md
fabric-os fleet ack: fabric-os/docs/operations/coordination/outbound/to-bridge-os-domain-portfolio-fleet-ack-2026-07-06.md
Joint ack: gtcx.infrastructure/domain/coordination/fabric-bridge-joint-ack.md
Domain infra witness: fabric-os/audit/evidence/domain-infra-health-latest.json
```

---

## Paste block — agile-os

```text
Initiative: INIT-DOMAIN-AGILE-PORTFOLIO · infra slice
Read: canon-os/operations/coordination/outbound/to-fleet-domain-portfolio-handoff-2026-07-06.md
Spine planning: agile-os/docs/operations/coordination/outbound/to-fabric-os-domain-portfolio-planning-2026-07-06.md
fabric-os fleet ack: fabric-os/docs/operations/coordination/outbound/to-agile-os-domain-portfolio-fleet-ack-2026-07-06.md
```

---

## Local evidence (fabric-os)

| Artifact              | Path                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------- |
| Fleet handoff receipt | `docs/operations/coordination/inbound/from-fabric-os-domain-portfolio-fleet-handoff-2026-07-06.md` |
| Infra slice ack       | `docs/operations/coordination/inbound/from-fabric-os-domain-agile-portfolio-ack-2026-07-06.md`     |
| Domain infra health   | `audit/evidence/domain-infra-health-latest.json`                                                   |
| Consumption runbook   | `docs/operations/runbooks/domain-infra-consumption.md`                                             |

```bash
node platform/scripts/domain-membership-filter.mjs --domain gtcx.infrastructure
node platform/scripts/qasc-dslc-ship-fleet-parity.mjs --domain gtcx.infrastructure --write
```
