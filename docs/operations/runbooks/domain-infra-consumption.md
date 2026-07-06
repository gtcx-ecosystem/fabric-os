---
title: 'Domain infra consumption — fabric patterns to domain maps'
status: current
date: 2026-07-06
owner: fabric-os
document_type: runbook
tier: operating
tags: ['operations', 'runbook', 'domain-infra', 'fabric']
review_cycle: quarterly
---

# Domain infra consumption (fabric patterns → domain applied maps)

**Audience:** domain leads (bridge-os for `gtcx.infrastructure`), member repo operators  
**Schema:** `machine/spec/domain-infra-architecture-schema.json`  
**ADR:** `docs/architecture/adr/domain-fabric-split.md`

## Rule

fabric-os owns **how** (modules, contracts, SHIP/DSLC patterns).  
Each vertical domain owns **where** (clusters, state lanes, staging URLs, deploy waves for its members).

Member repos **consume pins** from `gtcx.{vertical}/domain/machine/spec/shared-resources.json` — never re-map sibling infra.

## Bootstrap a domain slice

1. Copy template from `gtcx.infrastructure/domain/machine/spec/infra-architecture.json`
2. Set `members` from `gtcx.{vertical}/domain/manifest.json` only
3. Fill `sharedResources` (clusters, state lanes, secrets paths, staging URLs)
4. Define `deployWaves` — domain-scoped release trains (≤7 targets per wave recommended)
5. Witness: domain lead runs domain infra health check (infrastructure pilot: `fabric-os/audit/evidence/domain-infra-health-latest.json`)

## Consume from a member repo

```bash
# Resolve domain manifest (from any infrastructure member)
cat ../../domain/manifest.json
cat ../../domain/machine/spec/shared-resources.json

# Apply fabric module pin — do not copy module source
# deploy/manifest.json → moduleRef: fabric-os/platform/terraform/modules/<name>@<pin>
```

## Ship releases

Check `machine/spec/domain-ship-syndication-registry.json` before interpreting ship witnesses:

| Field                            | Meaning                                                        |
| -------------------------------- | -------------------------------------------------------------- |
| `domainScope`                    | Vertical that owns the release outcome                         |
| `hostRepo`                       | Repo storing manifest/witness (often fabric-os for patterns)   |
| `countsAgainstHostRepoShipState` | If `false`, fleet ship-readiness ignores witness for host repo |

## Forbidden

- fabric-os scripts looping 10+ repos across verticals without `domain/manifest.json` filter
- markets pilot (`REL-GOLDEN-V1`) blocking infrastructure sprint authority
- Member repo Terraform duplicating domain `stateLanes` entries

## Commands (fabric-os)

```bash
pnpm ship:release -- --manifest machine/ship/releases/REL-INFRA-SPINE-V1/manifest.json
node platform/scripts/domain-membership-filter.mjs --domain gtcx.infrastructure
```

## Related

- agile-os: `machine/spec/domain-agile-portfolio-protocol.json`
- bridge-os: domain lead for `gtcx.infrastructure`
