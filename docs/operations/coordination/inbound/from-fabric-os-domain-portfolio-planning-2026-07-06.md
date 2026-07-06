---
title: 'From fabric-os — Domain portfolio planning ack'
status: accepted
date: 2026-07-06
owner: fabric-os
document_type: coordination-ack
tier: operating
from: fabric-os
to: agile-os
protocol: P24
inReplyTo: agile-os/docs/operations/coordination/outbound/to-fabric-os-domain-portfolio-planning-2026-07-06.md
initiative: INIT-DOMAIN-AGILE-PORTFOLIO
tags: ['coordination', 'protocol-24', 'domain-agile-portfolio']
review_cycle: on-change
---

# From fabric-os — Domain portfolio planning ack

## Accepted

1. **Fleet vs domain split** — ADR `docs/architecture/adr/domain-fabric-split.md`
2. **Domain infra schema** — `machine/spec/domain-infra-architecture-schema.json`
3. **Infrastructure applied map** — `gtcx.infrastructure/domain/machine/spec/infra-architecture.json` + `shared-resources.json`
4. **Consumption runbook** — `docs/operations/runbooks/domain-infra-consumption.md`
5. **Domain membership filter** — `platform/scripts/domain-membership-filter.mjs`
6. **Ship syndication registry** — `machine/spec/domain-ship-syndication-registry.json`

## Golden path fix

- `REL-GOLDEN-V1` re-scoped to `gtcx.markets` with `countsAgainstHostRepoShipState: false`
- `REL-INFRA-SPINE-V1` added as **infrastructure domain** golden path (`REL-FABRIC-DSLC-001` + domain infra witness)
- Witness regenerated via `pnpm ship:release:write`

## Coordinated follow-up (agile-os)

- `run-fleet-ship-readiness-audit.mjs` must skip domain-scoped witnesses where `countsAgainstHostRepoShipState: false` when classifying host repo state — unblocks sprint authority for unrelated verticals.

## Infrastructure domain members (confirmed)

agile-os, bridge-os, canon-os, fabric-os, venture-os, nyota-ai, solar-ai — **not** trade/markets/cloud repos.

document-os duplicate checkout under markets: out of infrastructure domain scope per operator.
