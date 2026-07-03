---
title: 'BETSI — GTCX audit-readiness framework'
status: current
date: 2026-07-03
owner: fabric-os
document_type: protocol
tier: critical
tags: [betsi, governance, audit-readiness, soc2, iso27001, fleet]
review_cycle: quarterly
---

# BETSI — Banking · Enterprise · Technical · Security · Institutional

A fleet-wide, staged audit-readiness framework so every GTCX repo is always
**prepared to pass** bank / enterprise / government audits — and to exceed them.
BETSI folds the SOC 2 / ISO 27001 control package (`../regulatory/`) into a
reusable protocol with a stage model, per-repo contracts, a self-testing gate,
and a provisioner.

## The five domains

|       | Domain        | Covers                                                                    | Standards                    |
| ----- | ------------- | ------------------------------------------------------------------------- | ---------------------------- |
| **B** | Banking       | settlement integrity, transaction audit trail, AML/KYC, sovereign custody | SOC 2 PI, FATF, PvP          |
| **E** | Enterprise    | BCP/DR, vendor/subprocessor, data handling + SLAs                         | SIG/CAIQ, SOC 2 A1           |
| **T** | Technical     | secure SDLC, change mgmt, assurance gates, execution evidence             | SOC 2 CC5/CC8, ISO A.8.25–32 |
| **S** | Security      | access, encryption/KMS, monitoring, IR, vuln mgmt                         | SOC 2 CC6/CC7, ISO A.8       |
| **I** | Institutional | data residency, per-country KMS, DPA/DSAR, EITI transparency              | ISO A.5.34, GDPR-equiv, EITI |

Full decomposition (families → standard → evidence type): `machine/spec/betsi-framework.json`.

## Maturity stages (prepare → pass → exceed)

| Stage  | Name                     | Meaning                                                                                                            |
| ------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| **S0** | Unprovisioned            | no contract (fleet default)                                                                                        |
| **S1** | Design-adequate (Type I) | control matrix + policies/SOPs authored; every claim cites resolving evidence — passes a preliminary/design review |
| **S2** | Operating (Type II)      | SOPs run on cadence, producing dated evidence records                                                              |
| **S3** | Attested (Type III)      | independent auditor opinion on file                                                                                |
| **S4** | Exceeding                | continuous automated assurance — the moat, not the checkbox                                                        |

**Honesty line (enforced):** S1 (designed) never implies S2 (operating) or S3
(attested). `betsi:check` FAILS a stage claim whose evidence path does not
resolve — fabricating evidence is the worst failure.

## How a repo adopts BETSI

```bash
# 1. provision a contract skeleton at a target stage
node ../fabric-os/platform/scripts/betsi-provision.mjs --repo-root . --repo <name> --stage S1
# 2. fill each EVIDENCE-SLOT with a real path (own artifact or ../fabric-os/... x-ref, Protocol 24)
# 3. prove it
node ../fabric-os/platform/scripts/checks/betsi-check.mjs --repo-root . --write
```

Witness → `audit/evidence/betsi-latest.json`. Gate self-test:
`node --test platform/scripts/checks/tests/betsi-check.test.mjs`.

## Fleet stage register

`machine/spec/betsi-fleet-index.json` — current: **fabric-os S1** (reference),
**gtcx-os S1** (first adopter); all other repos S0 pending provisioning.

## Rollout map (honest)

| Repo                 | Now  | Next | Gap to next                                                               |
| -------------------- | ---- | ---- | ------------------------------------------------------------------------- |
| fabric-os            | S1 ✓ | S2   | run the 4 SOPs on cadence → dated records                                 |
| gtcx-os              | S1 ✓ | S2   | same + close the 10 design-achievable gaps in the regulatory gap-register |
| bridge-os / canon-os | S0   | S1   | provision + cross-reference the fleet corpus                              |
| others               | S0   | S1   | provision when audit-relevant                                             |

Cross-repo adoption is filed per [Protocol 24](https://github.com/gtcx-ecosystem/gtcx-docs). BETSI does not fork the AaaS lane (bridge-os scoring, canon-os registry) — it composes them.
