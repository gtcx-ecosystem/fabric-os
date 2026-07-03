---
title: 'External demo index'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: critical
authority: fabric-os demo readiness
version: 1.0.0
review_cycle: on-change
tags: [fabric-os, demo, platform-services]
---

# External Demo Index

The fabric-os demo surface is operational: control-plane, compliance
intelligence gateway, replay protection, and USSD edge access. These demos are
not feature tours. Each story shows an enforced invariant with cited code paths
and demo-grade synthetic data only.

Run the verifier:

```bash
pnpm demo:check
```

## Demo Matrix

| Application                  | Demo                             | Persona            | JTBD                         | Workflow             | WOW moment                                                                        | Env need                                  | Runbook                                  |
| ---------------------------- | -------------------------------- | ------------------ | ---------------------------- | -------------------- | --------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------- |
| Control-plane and deployment | The no-fake-deploy close         | platform-operator  | JTBD-fleet-health-witness    | WF-FLEET-OBS-001     | Required unhealthy services block a ship claim even when package gates are green. | offline-contract + staging for live probe | `fabric-control-plane-demo-pack.md`      |
| Control-plane and deployment | Handoff to seal                  | sibling-integrator | JTBD-staging-substrate-ready | flow-staging-handoff | Fabric turns an inbound staging blocker into an outbound evidence seal.           | staging credentials for apply             | `fabric-control-plane-demo-pack.md`      |
| Control-plane and deployment | Rollback evidence before launch  | platform-operator  | JTBD-fleet-health-witness    | WF-DEPLOY-CHOREO-001 | Release evidence is generated before a risky rollout, not after.                  | offline-contract                          | `fabric-control-plane-demo-pack.md`      |
| Compliance gateway           | The regulator asks once          | compliance-buyer   | JTBD-security-evidence-path  | EXR-003              | Gateway answers with signed audit posture and hides routine noise.                | local service + token                     | `fabric-compliance-gateway-demo-pack.md` |
| Compliance gateway           | Agent wakes up informed          | compliance-buyer   | JTBD-security-evidence-path  | EXR-003              | MCP resources surface exceptions before the user asks.                            | local gateway + MCP token                 | `fabric-compliance-gateway-demo-pack.md` |
| Compliance gateway           | Budget-aware intelligence        | platform-operator  | JTBD-fleet-health-witness    | WF-FABRIC-DEMO-001   | Provider routing degrades cost without dropping audit trace.                      | local service + test keys or mocks        | `fabric-compliance-gateway-demo-pack.md` |
| Replay guard                 | Offline capture is accepted once | platform-operator  | JTBD-fleet-health-witness    | WF-FLEET-OBS-001     | First valid offline envelope passes and is audited.                               | local replay guard                        | `fabric-replay-guard-demo-pack.md`       |
| Replay guard                 | Duplicate authority is refused   | platform-operator  | JTBD-fleet-health-witness    | WF-FLEET-OBS-001     | Same nonce is rejected before downstream settlement.                              | local replay guard                        | `fabric-replay-guard-demo-pack.md`       |
| Replay guard                 | Production fails closed          | security-operator  | JTBD-security-evidence-path  | EXR-003              | Missing Redis blocks production replay verification.                              | offline-contract                          | `fabric-replay-guard-demo-pack.md`       |
| USSD handler                 | Producer gets a clean path       | sibling-integrator | JTBD-staging-substrate-ready | EXR-001              | Feature-phone flow resolves without a dashboard or app install.                   | local service                             | `fabric-ussd-handler-demo-pack.md`       |
| USSD handler                 | Bad input stays calm             | sibling-integrator | JTBD-staging-substrate-ready | EXR-001              | Invalid payloads return human-safe errors, not stack traces.                      | local service                             | `fabric-ussd-handler-demo-pack.md`       |
| USSD handler                 | Low bandwidth is observable      | platform-operator  | JTBD-fleet-health-witness    | WF-FLEET-OBS-001     | Metrics prove edge access health without screen sharing.                          | local service                             | `fabric-ussd-handler-demo-pack.md`       |

## Ground Truth Sources

| Source            | Path                                                                                |
| ----------------- | ----------------------------------------------------------------------------------- |
| Data platform ADR | `docs/architecture/decisions/ADR-002-data-platform-postgres-pgvector-timeseries.md` |
| Deploy readiness  | `docs/operations/deployment/data-platform-external-deploy-readiness.md`             |
| JTBD catalog      | `machine/ux/jtbd/catalog.json`                                                      |
| Workflow catalog  | `machine/spec/workflows/e2e-catalog.json`                                           |
| Demo seed SQL     | `deploy/migrations/seeds/demo/001_fabric_external_demo_replay_events.sql`           |
| Demo verifier     | `platform/scripts/demo-pack-check.mjs`                                              |

## Scaffold-Only Or Skipped Surfaces

| Surface                                                            | Reason skipped                                                                               |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `platform/tools/docs-site`                                         | Static documentation site; no current repo-local external narrative beyond publishing docs.  |
| `platform/tools/kyc-screening`                                     | Lambda handler package, but no repo-local external demo data or deploy runbook yet.          |
| `platform/tools/eval-pipeline`                                     | Internal evaluation pipeline; useful in assurance demos but not a core external app surface. |
| `platform/tools/low-bandwidth`                                     | Middleware library, not a standalone external app.                                           |
| `platform/tools/audit-signer` and `platform/tools/compliance-data` | Library/data packages consumed by demos, not standalone demo surfaces.                       |
