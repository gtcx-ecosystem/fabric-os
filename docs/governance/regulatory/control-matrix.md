---
title: 'GTCX Control Matrix — SOC 2 / ISO 27001 design mapping'
status: current
date: 2026-07-03
owner: fabric-os
document_type: control-matrix
tier: critical
tags: [fabric-os, governance, regulatory, soc2, iso27001, control-matrix]
review_cycle: quarterly
---

# GTCX Control Matrix

Maps each applicable SOC 2 Trust Services Criterion (and ISO 27001 Annex A
cross-reference) to the **implementing control** and its **evidence path**, with
an honest **design status**. This is a **design-adequacy (Type I)** artifact:
`designed` means the control exists and is verifiable now; it does **not** assert
operating effectiveness over time (Type II — see the "Type II" column).

**Honesty rule:** a criterion with no real control is marked `gap`, never
fabricated. Every `designed` row cites an artifact verified on 2026-07-03 (live
`aws` describe or a committed file).

Control owners use `agent:<role>` pending escalation to CISO / Legal / Board.

## Trust Services Criteria — Common Criteria (CC)

| Criterion                                | ISO 27001 A.   | Control                                                              | Evidence path                                                                                                        | Status                       | Type II still needed                  |
| ---------------------------------------- | -------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------- |
| CC1.1 Control environment / governance   | A.5.1          | Governance docs, ADR discipline, org ownership model                 | `docs/governance/`, 1058 ADRs `docs/architecture/decisions/`                                                         | partial                      | board charter, org chart, HR controls |
| CC1.2–1.4 Board oversight, competence    | A.5.2–5.4      | —                                                                    | —                                                                                                                    | gap                          | governance policy (this package)      |
| CC2.1 Communication of controls          | A.5.1          | AaaS lane, this control matrix, assurance runbook                    | `docs/operations/runbooks/assurance/soc2.md`, this file                                                              | partial                      | evidence of internal comms cadence    |
| CC3.1 Risk assessment                    | A.5.7, A.8.8   | 87 threat models, pen-test scoping                                   | `**/*threat-model*.md`, `audit/`                                                                                     | partial                      | annual risk-assessment record         |
| CC4.1 Monitoring of controls             | A.5.35         | AWS Config rules, Detective, CloudTrail, flow logs                   | `deploy/terraform/modules/{config-rules,detective,flow-logs}`, live `gtcx-production-cloudtrail-logs` bucket         | designed                     | continuous-monitoring evidence        |
| CC5.1–5.3 Control activities             | A.8            | Gate chain (qasc/ship-gates), CI validation                          | `platform/tools/scripts/validate-all.mjs`, gtcx-os `pnpm check:defenses`                                             | partial                      | change-tickets over time              |
| CC6.1 Logical access                     | A.8.2, A.8.3   | TradePass auth + tenant + signed-edge guards; EKS RBAC; IAM          | gtcx-os `.../shared/src/auth/{tenant,signed-edge,tradepass-auth}.guard.ts`; `deploy/terraform/modules/irsa-platform` | designed                     | quarterly access-review records       |
| CC6.2–6.3 Provisioning / de-provisioning | A.8.2          | IRSA, vault-issued creds, KMS-scoped                                 | `deploy/terraform/modules/{secrets,vault}`                                                                           | partial                      | joiner/mover/leaver logs              |
| CC6.6 Encryption in transit              | A.8.24         | RDS `rds.force_ssl=1` (prod+staging param groups); Linkerd mTLS      | live param groups `gtcx-{production,staging}-pg-params`; `deploy/terraform` (Linkerd)                                | designed                     | —                                     |
| CC6.7 Encryption at rest                 | A.8.24         | RDS StorageEncrypted (all 7 instances), KMS incl. per-sovereign keys | live `StorageEncrypted=True`; `alias/gtcx-production-sovereign-gh-bog`, `modules/kms-{signing,sovereign-signing}`    | designed                     | key-rotation cadence evidence         |
| CC6.8 Malicious-code / boundary          | A.8.7, A.8.20  | WAF, VPC, security groups, WORM audit                                | `deploy/terraform/modules/{waf,vpc,worm-audit}`                                                                      | designed                     | —                                     |
| CC7.1 Detection / config baselines       | A.8.16         | Config rules, Detective, flow logs                                   | `modules/{config-rules,detective,flow-logs}`                                                                         | designed                     | monitoring-alert history              |
| CC7.2–7.4 Incident response              | A.5.24–5.28    | IR runbooks (3 existing) + IR policy (this package)                  | `docs/operations/runbooks/` IR docs                                                                                  | partial                      | incident post-mortems                 |
| CC8.1 Change management                  | A.8.32         | Conventional commits, CI, gate chain, ADRs                           | `.github/workflows/`, ADRs, gate chain                                                                               | partial                      | change-approval records               |
| CC9.1 Risk mitigation / BCP              | A.5.29, A.5.30 | Multi-AZ, 30–35d PITR backups, backup module, multi-region module    | live RDS `MultiAZ=True`,`BackupRetention 30/35`,`PITR`; `modules/{backup,multi-region}`                              | designed (BCP), partial (DR) | tested DR restore                     |

## Additional categories

| Criterion                 | ISO 27001 A.   | Control                                                              | Evidence path                                                             | Status               | Type II still needed        |
| ------------------------- | -------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------- | --------------------------- |
| A1.1–1.2 Availability     | A.5.30         | Multi-AZ, backups, PITR, deletion-protection ON, EKS HA              | live RDS + 3 EKS clusters                                                 | designed             | uptime SLO evidence         |
| C1.1–1.2 Confidentiality  | A.5.12, A.8.10 | Data classification (this package), tenant isolation, KMS, WORM      | guards + `modules/worm-audit`                                             | partial              | retention/erasure runs      |
| P (Privacy) / Sovereignty | A.5.34         | Per-country KMS + data residency (af-south-1), per-sovereign signing | `alias/gtcx-production-sovereign-gh-bog`, `modules/kms-sovereign-signing` | designed (residency) | DPA execution, DSAR process |

## Verified account controls (2026-07-03, live `aws`)

- Root MFA enabled (`iam get-account-summary`).
- Production RDS: `DeletionProtection=True`, `PubliclyAccessible=False`.
- CloudTrail + VPC flow logs buckets present (`gtcx-production-cloudtrail-logs`, `*-vpc-flow-logs-*`).

## Reading the status column

- `designed` — control exists + verified now; suitable for Type I design review.
- `partial` — technical substrate exists; policy/procedure documentation being completed in this package.
- `gap` — no control yet; see the gap register.

See: [gap-register.md](./gap-register.md) · [policies/](./policies/) · [system-description.md](./system-description.md)
