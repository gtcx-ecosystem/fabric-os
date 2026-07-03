---
title: 'Fabric demo readiness report'
status: current
date: 2026-07-03
owner: fabric-os
document_type: audit-report
tier: critical
authority: ADR-002
version: 1.0.0
review_cycle: on-change
tags: [fabric-os, demo, deployment, data-platform]
---

# Fabric Demo Readiness Report

## Verdict

fabric-os is package-ready for external demo preparation on the ADR-002 data
platform path. The package now has a scored data-platform readiness gate, a
scored persona-demo-pack gate, demo-grade seed data, and cited demo runbooks for
the real application surfaces this repo ships.

This is not a live production deployment claim. External live readiness still
requires AWS credentials, network access, Docker where images are built,
Terraform/CodeBuild/Argo CD/EKS execution, DNS/TLS ingress for
`fabric.gtcx.africa`, migrations, seeds in non-production only, and live health
checks that exit 0.

## Phase 0: Data Platform

| Area                        |   Score | Evidence                                                                                                                                   |
| --------------------------- | ------: | ------------------------------------------------------------------------------------------------------------------------------------------ |
| ADR-002 alignment           | 100/100 | `pnpm data-platform:check`                                                                                                                 |
| Guarded extension migration | 100/100 | `deploy/migrations/audit/002_data_platform_extensions_and_replay_timeseries.sql`                                                           |
| Time-series BRIN coverage   | 100/100 | `gtcx_audit.replay_events`, `public.audit_records` timestamp indexes                                                                       |
| Vector restraint            | 100/100 | No vector columns added without a verified fabric-owned consumer                                                                           |
| Demo seed safety            | 100/100 | `deploy/migrations/seeds/demo/001_fabric_external_demo_replay_events.sql`; production seed refused by `deploy/03-platform/scripts/seed.sh` |
| External deploy path        | 100/100 | `docs/operations/deployment/data-platform-external-deploy-readiness.md`; host target `fabric.gtcx.africa`                                  |

## Phase 1: Demo Packs

| Application surface                       | Demo count | Evidence                                                          |
| ----------------------------------------- | ---------: | ----------------------------------------------------------------- |
| Control-plane and deployment choreography |          3 | `docs/operations/runbooks/fabric-control-plane-demo-pack.md`      |
| Compliance gateway and MCP                |          3 | `docs/operations/runbooks/fabric-compliance-gateway-demo-pack.md` |
| Replay guard                              |          3 | `docs/operations/runbooks/fabric-replay-guard-demo-pack.md`       |
| USSD handler                              |          3 | `docs/operations/runbooks/fabric-ussd-handler-demo-pack.md`       |

Each demo cites real implementation, PRD, JTBD, workflow, and seed evidence
paths. Scaffold-only/library-only surfaces are listed as skipped in
`docs/operations/platform-services/external-demo-index.md` rather than demoed as
vaporware.

## Verification Commands

| Command                                                                                          | Result         |
| ------------------------------------------------------------------------------------------------ | -------------- |
| `pnpm data-platform:check`                                                                       | 100/100        |
| `pnpm demo:check`                                                                                | 100/100        |
| `pnpm docs:operations:check`                                                                     | 65/65          |
| `pnpm docs:ux:check`                                                                             | 100/100        |
| `pnpm lint`                                                                                      | exit 0         |
| `pnpm typecheck`                                                                                 | exit 0         |
| `pnpm --filter @gtcx/compliance-gateway test`                                                    | 553/553        |
| `pnpm --filter @gtcx/compliance-gateway-mcp test`                                                | 23/23          |
| `pnpm --filter @gtcx/replay-protection test`                                                     | 167/167        |
| `pnpm --filter @gtcx/ussd-handler test`                                                          | 117/117        |
| `pnpm dslc:release -- --manifest machine/dslc/releases/REL-FABRIC-DSLC-001/manifest.json --json` | 100/100, ready |
| `pnpm ship:release -- --manifest machine/ship/releases/REL-FABRIC-DSLC-001/manifest.json --json` | 100/100, ready |

## Honest Boundary

Package readiness is complete for this scope. Live demo/staging/production
readiness is complete only after `fabric.gtcx.africa` DNS/TLS/ingress and the
AWS-owned deploy path have been executed and verified with live health evidence.
