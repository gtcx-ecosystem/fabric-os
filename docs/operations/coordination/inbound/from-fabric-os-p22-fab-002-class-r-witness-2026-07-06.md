---
title: 'P22-FAB-002 Class R witness — markets-os deploy infra'
status: current
date: 2026-07-06
owner: fabric-os
document_type: coordination-witness
tier: operating
tags: ['coordination', 'deployment', 'P22-FAB-002']
review_cycle: on-change
---

# P22-FAB-002 Class R witness

**Story:** `P22-FAB-002` — Own markets-os deployment infrastructure residual gates  
**Authority:** Class R (engineering) · D6 AWS/EKS lanes parallel — do not halt session

## Class R acceptance (PASS)

| Criterion                                           | Witness                                                                 |
| --------------------------------------------------- | ----------------------------------------------------------------------- |
| Ack markets-os handoff 2026-07-03                   | `from-markets-os-deploy-infra-ownership-ack-2026-07-03.md`              |
| Document gtcx-deploy / CodeBuild deploy identity    | Handoff ack § deploy custody; deploy identity guard in CodeBuild runner |
| Vault / A3 production path documented               | Handoff ack § production secrets ceremony (Class A apply deferred)      |
| Terraform FIPS, PG16, VPC AZ/subnet                 | `deploy/terraform/modules/vpc` + `database` terraform test 6/6 + 9/9    |
| markets-staging pg_cron → gtxmarkets                | Database module test + variable default                                 |
| Secrets hygiene (RDS truth / single rotation owner) | Handoff ack § DATABASE_URL rule                                         |
| tflint / trivy / Infracost lane                     | `audit/evidence/terraform-static-cost-check-latest.json`                |

## Parallel lanes (PASS)

- legalops · SECAS parallel · supply chain · maturity · deployment-ops 25/25

## D6 parallel (logged — not session stop)

| Check                   | Blocker                                        | Lane                          |
| ----------------------- | ---------------------------------------------- | ----------------------------- |
| `markets-staging-chain` | AWS SM + EKS kubectl unreachable (TLS timeout) | D6 — operator vault / cluster |
| `fleet-observability`   | EKS API unreachable from agent host            | D6 — operator cluster         |

## Deferred Class A

- `gtcx-production-deploy-executor` provisioning
- A3 production secrets materialization
- `gtcx/<env>/infracost-api-key` in AWS SM
- Cloudflare DNS cutover for `markets-staging.gtcx.markets`

## Pilot ship witness

`audit/evidence/pilot-ship-ready-fabric-os-latest.json` — `security-deploy-lane-partial`
