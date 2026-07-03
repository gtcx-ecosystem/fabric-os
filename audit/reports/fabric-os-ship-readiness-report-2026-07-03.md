---
title: 'fabric-os ship-readiness report'
status: current
date: 2026-07-03
owner: fabric-os
authority: GTCX-QASC-001
version: 1.0.0
---

# fabric-os Ship-Readiness Report

Verdict: **PACKAGE SHIPPED / PHASE-SHIPPED BLOCKED**.

Fabric-os now honestly credits its current implementation and clears the local
QASC, DSLC, SHIP, docs, service-fabric, and validation gates. It cannot honestly
be marked live phase-shipped because the current staging health witness still
has required services returning 503.

## Gate state

| Area              |                                Score / result | Evidence                                                               |
| ----------------- | --------------------------------------------: | ---------------------------------------------------------------------- |
| QASC repo         |                             100/100, complete | `pnpm qasc:repo -- --repo fabric-os --json` at `1bca3c0f`              |
| QASC loop         |                        100/100 in 1 iteration | `audit/evidence/qasc-loop-latest.json`                                 |
| MPR               |                                       100/100 | `audit/evidence/mpr-repo-latest.json`                                  |
| SIGNAL            |                                   L5, 100/100 | `audit/evidence/signal-maturity-latest.json`                           |
| DSLC release      |                                ready, 100/100 | `audit/evidence/dslc-release-REL-FABRIC-DSLC-001-latest.json`          |
| SHIP release      |                                ready, 100/100 | `audit/evidence/ship-release-REL-FABRIC-DSLC-001-latest.json`          |
| Repo validation   |                                         56/56 | `node platform/tools/scripts/validate-all.mjs`                         |
| Docs IA           |                                         10/10 | `pnpm docs:ia:check`                                                   |
| UX / EXR trace    |                                       100/100 | `pnpm docs:ux:check`                                                   |
| Ops contract      |                                         19/19 | `pnpm fabric:ops-contracts:check`                                      |
| Service compass   | core green, witness records fleet runner gaps | `pnpm fabric:compass:check -- --json`                                  |
| Live fleet health |                                       blocked | `audit/evidence/cross-repo-health/cross-repo-health-probe-latest.json` |

## Triage

| Blocker                                                                        | Classification                     | Evidence                                                                                                                  | Resolution                                                                                                  |
| ------------------------------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `pm/` and `ops/` migration drift in service-fabric registers and ops contracts | tooling-stale fixed                | `platform/scripts/service-fabric-compass-check.mjs`, `platform/scripts/fabric-ops-policy-contract-check.mjs`              | Path aliases now credit canonical `machine/` and `operations/` surfaces.                                    |
| Missing UX/JTBD catalog and EXR trace recognition                              | tooling-stale fixed                | `machine/ux/jtbd/catalog.json`, `platform/scripts/docs-ux-check.mjs`, `platform/scripts/lib/evaluate-product-charter.mjs` | UX/EXR now scores 100/100 from canonical machine UX records.                                                |
| SECAS card gate missing cards                                                  | built but unprovisioned docs fixed | `docs/operations/secas/cards-*.md`, `platform/scripts/secas-cards-check.mjs`                                              | Cards are source-backed and placed in the approved SECAS folder contract.                                   |
| Secret scan timeout in full validation                                         | gate implementation fixed          | `platform/tools/scripts/validate-all.mjs`, `platform/tools/scripts/secret-scan-gate.mjs`                                  | Timeout increased for secret scanning; direct gitleaks scan reports no leaks.                               |
| Staging required service health                                                | needs live runtime remediation     | cross-repo health witness; pod describes for `gtcx-agx-staging` and `sovereign-staging`                                   | Not fixed here. Required services still return 503; pods show startup probe failures and exit 137 restarts. |

## Live deployment boundary

Current live health is **not shipped**:

- `sovereign`: 503, required.
- `agx-api`: 503, required.
- `intelligence`: 503, required.
- `compliance-gateway`: 525, optional.
- `exploration-os-verifier`: 200, optional.

Read-only Kubernetes evidence shows `gtcx-agx-staging` is `CrashLoopBackOff`
with exit code 137 and startup probe connection refusals. `sovereign-staging`
is running but not ready, also with exit code 137 restarts and startup probe
connection refusals.

## Commits

- `0a08bd50` — migrated service gates, UX trace, SECAS cards, and ops docs.
- `b17c864d` — current canon/legalops/health witnesses.
- `9383b337` — QASC/DSLC/SHIP readiness witnesses.
- `edd4f036` — secret-scan timeout fix.
- `a987a689` — final validation witnesses.
- `1bca3c0f` — fresh failing fleet health witness.

## Final statement

This repo is **package-shipped** at QASC 100/100, MPR 100/100, SIGNAL L5, DSLC
ready, SHIP ready, and repo validation 56/56. It is **not live phase-shipped**
until the required staging services stop returning 503 and the live health probe
exits 0.
