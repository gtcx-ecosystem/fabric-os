---
title: 'Data Retention Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, data-retention, backup, erasure, soc2, iso27001]
review_cycle: annual
---

# Data Retention Policy

## Purpose

This policy defines how long GTCX retains data across its service fabric, how
backups are held and protected, and how the immutable audit ledger preserves a
tamper-evident record. It states honestly which retention values are configured
today and which erasure and subject-request obligations remain planned or require
operating evidence.

This is a **design-stage (Type I)** artifact. It documents controls verifiable
now and does not assert operating effectiveness over time. No "compliant" or
"certified" claim is made.

## Scope

Applies to operational databases, per-environment audit ledgers, database
backups and point-in-time recovery windows, and log stores managed in
`fabric-os`. Data classification tiers are defined in the sibling
data-classification policy and govern how retention is applied per dataset.

## Policy statements

1. **Operational backup retention.** Operational databases must retain backups
   for 30 days, enabling point-in-time recovery across that window.
2. **Audit retention.** Audit databases must retain backups for 35 days, longer
   than operational data, reflecting their evidentiary role.
3. **Backup immutability.** Backups must be held in an immutable store so
   retained data cannot be altered or deleted before its retention expires.
4. **Audit-ledger immutability.** The audit ledger must be write-once
   (WORM-adjacent) so historical records cannot be rewritten.
5. **Retention by classification.** Confidential and sovereign-restricted data
   inherit at least the retention floors above; sovereign-restricted data is
   retained only within its sovereign key and region domain.
6. **Erasure and subject requests.** Defined erasure and data-subject-access
   (DSAR) procedures must exist and be executed on request; these are currently
   planned and require operating evidence before being asserted.
7. **No premature deletion.** Deletion protection must remain enabled on
   production databases (see BC/DR policy).

## Implementing controls + evidence path

- **Operational backup retention (30 days)** — RDS `BackupRetentionPeriod=30`
  on operational instances (verified live 2026-07-03).
- **Audit backup retention (35 days)** — RDS `BackupRetentionPeriod=35` on
  `gtcx-*-audit` instances (verified live 2026-07-03).
- **Point-in-time recovery** — RDS PITR enabled across in-scope instances.
- **Immutable backup substrate** — `deploy/terraform/modules/backup` (immutable
  vault).
- **Immutable audit ledger** — separate audit database per environment
  (`gtcx-*-audit`) plus `deploy/terraform/modules/worm-audit` (write-once audit
  store).
- **Deletion protection** — RDS `DeletionProtection=True` (production, verified
  live 2026-07-03).

## Roles & responsibilities

- `agent:platform-architect` — owns backup retention configuration and the
  immutable backup module.
- `agent:security-engineer` — owns audit-ledger immutability, deletion
  protection, and erasure controls.
- `agent:data-steward` (pending named owner) — owns per-dataset retention
  schedules and execution of erasure / DSAR requests.

Ownership uses the `agent:<role>` model pending escalation to CISO / Legal.

## Exceptions

Legal hold overrides scheduled deletion and must be recorded. Any dataset unable
to meet its retention floor must be logged in the gap register with a remediation
date and approved by `agent:security-engineer`.

## Review cadence

Reviewed annually, or on any change to backup retention values, the audit-ledger
design, or applicable legal retention obligations.

## Mapped criteria

- **SOC 2:** C1.1–C1.2 (confidentiality — retention and disposal), CC6.5
  (data disposal), A1.2 (backup / recovery infrastructure).
- **ISO 27001 Annex A:** A.5.33 (protection of records), A.8.10 (information
  deletion), A.8.13 (information backup).

## Type II / PLANNED items flagged

- **Actual retention enforcement over time — Type II.** Retention values are
  configured; evidence that data is disposed on schedule requires operating
  records.
- **Erasure runs — Type II / PLANNED.** Erasure procedure defined here; executed
  erasure evidence not yet produced.
- **DSAR process — PLANNED.** Data-subject-access request handling is designed
  but not yet operational (cross-ref sovereignty / privacy in control matrix).
