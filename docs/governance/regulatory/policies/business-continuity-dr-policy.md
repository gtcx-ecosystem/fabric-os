---
title: 'Business Continuity & Disaster Recovery Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, bcp, dr, availability, soc2, iso27001]
review_cycle: annual
---

# Business Continuity & Disaster Recovery Policy

## Purpose

This policy establishes how GTCX designs for the continuity and recoverability
of its service fabric so that customer-facing platforms and the sovereign
verification protocols survive component, zone, and regional failure. It defines
the availability design that exists today and states — honestly — which recovery
guarantees are designed versus which still require operating evidence.

This is a **design-stage (Type I)** artifact. It documents controls that are
verifiable now. It does **not** assert operating effectiveness over time, and it
does not claim a proven or certified disaster-recovery capability.

## Scope

Applies to the production and staging data planes managed in `fabric-os`: RDS
PostgreSQL instances, the per-environment audit databases, EKS clusters
(production, staging, testnet-pilot), and the Terraform-managed backup and
multi-region substrate under `deploy/terraform/`. Client-side and third-party
SaaS continuity are out of scope.

## Policy statements

1. **Zone-fault tolerance.** Production and staging primary databases must run
   Multi-AZ so that an availability-zone failure triggers automatic failover
   without a restore.
2. **Point-in-time recoverability.** All in-scope databases must retain
   continuous point-in-time recovery (PITR) so any moment within the retention
   window can be reconstructed.
3. **Immutable backups.** Backups must be retained in an immutable
   (delete-protected) store so that accidental or malicious deletion cannot
   destroy the recovery baseline.
4. **Deletion protection.** Production databases must have deletion protection
   enabled to prevent inadvertent teardown.
5. **Regional recovery design.** A multi-region recovery path must exist as
   infrastructure-as-code so recovery is not dependent on manual reconstruction.
6. **Recovery objectives.** RPO and RTO targets are set as **planned targets**
   (see below) and are not asserted as achieved until validated by a tested
   restore.
7. **Tested restore requirement.** A disaster-recovery restore must be exercised
   and evidenced; until then, DR is treated as designed-but-unproven.

## Implementing controls + evidence path

- **Multi-AZ availability** — RDS `MultiAZ=True` on production and staging
  (verified live 2026-07-03 via `aws rds describe-db-instances`).
- **Point-in-time recovery** — RDS PITR enabled; backup retention 30 days
  (operational instances) / 35 days (audit instances).
- **Immutable backup substrate** — `deploy/terraform/modules/backup` (immutable
  vault configuration).
- **Deletion protection** — RDS `DeletionProtection=True` (production, verified
  live 2026-07-03).
- **Multi-region recovery design** — `deploy/terraform/modules/multi-region`.
- **Compute high availability** — three EKS clusters (production, staging,
  testnet-pilot) providing workload redundancy.

## Recovery objectives (targets, not verified)

- **RPO target (PLANNED):** ≤ 5 minutes for operational databases, achievable in
  principle via PITR; not yet validated by restore.
- **RTO target (PLANNED):** ≤ 4 hours for a full regional recovery; not yet
  validated by restore.

These are targets. They become measured commitments only after a tested restore
produces operating evidence.

## Roles & responsibilities

- `agent:platform-architect` — owns the availability and recovery design and the
  Terraform backup/multi-region modules.
- `agent:security-engineer` — owns deletion protection, immutability, and access
  controls over backups.
- `agent:builder` — owns EKS cluster health and workload redundancy.
- `agent:sre` (pending escalation to a named on-call owner) — owns execution and
  evidencing of the tested DR restore.

Ownership uses the `agent:<role>` model pending escalation to CISO / Board.

## Exceptions

Exceptions require documented approval from `agent:security-engineer` and must be
logged in the gap register with a remediation date. Non-production
(testnet-pilot) workloads may operate without Multi-AZ where explicitly recorded.

## Review cadence

Reviewed annually, or on any material change to the data-plane topology, backup
retention, or regional architecture, whichever comes first.

## Mapped criteria

- **SOC 2:** CC9.1 (risk mitigation / BCP), A1.1–A1.2 (availability), CC7.5
  (recovery).
- **ISO 27001 Annex A:** A.5.29 (continuity during disruption), A.5.30 (ICT
  readiness for business continuity), A.8.13 (information backup).

## Type II / PLANNED items flagged

- **Tested DR restore — requires operating evidence (Type II).** Backups and the
  multi-region module are designed; a proven, timed restore is not yet evidenced.
- **RPO / RTO — PLANNED targets**, not measured commitments.
- **Uptime SLO evidence — Type II**, pending continuous availability records.
