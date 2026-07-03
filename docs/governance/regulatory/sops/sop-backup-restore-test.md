---
title: 'SOP — Backup Restore Test'
status: current
date: 2026-07-03
owner: fabric-os
document_type: sop
tier: operating
tags: [fabric-os, governance, regulatory, sop, backup, dr, soc2]
review_cycle: quarterly
---

# SOP — Backup Restore Test

## Purpose

Prove that GTCX backups are not only taken but restorable, by periodically
restoring production data to an isolated target and validating integrity. A
backup that has never been restored is unverified. Supports CC9.1 / A1.1 /
A.5.29–A.5.30.

## Trigger / cadence

Quarterly restore test, and after any material change to the database topology,
backup retention, or encryption configuration.

## Prerequisites

- Access to production RDS (af-south-1) and an isolated restore target
  (non-production account/VPC).
- Backup configuration from `deploy/terraform/modules/backup` and the live RDS
  settings (`BackupRetention 30/35`, `PITR` enabled, `StorageEncrypted=True`).
- Recorded runs are Type II evidence; this SOP defines the procedure.

## Step-by-step procedure

1. Confirm automated backups and PITR are active:
   `aws rds describe-db-instances --query
'DBInstances[].{Id:DBInstanceIdentifier,Retention:BackupRetentionPeriod,
Encrypted:StorageEncrypted}'`.
2. Select a recovery point (latest restorable time or a chosen snapshot):
   `aws rds describe-db-instances --query
'DBInstances[].LatestRestorableTime'`.
3. Restore to an isolated target instance:
   `aws rds restore-db-instance-to-point-in-time` (or
   `restore-db-instance-from-db-snapshot`) into the non-production VPC.
4. Wait for `available`, then connect to the restored instance in isolation.
5. Validate integrity: row counts on key tables, referential checks, and a
   sample application read; record the actual recovery time achieved (RTO) and
   the recovery point reached (RPO).
6. Confirm the restored data is encrypted at rest and not publicly accessible.
7. Tear down the restore target to avoid data sprawl and cost.
8. Record recovery point, RTO/RPO measured, validation results, operator, and
   timestamp. File any gap (missed RTO/RPO) as a DR remediation ticket.

## Evidence produced

Restore-test record under `audit/evidence/backup-restore-test-YYYY-QN.json`,
including measured RTO/RPO and integrity results. This record is **Type II
operating evidence** and is what upgrades the DR control from partial to tested.

## Owner

fabric-os infrastructure (agent:builder / infrastructure-lead), reviewed by SecOps.

## Execution safety (added 2026-07-03 after a real incident)

The restore-drill spins up a BILLABLE instance. It MUST run as a **detached
script with an independent teardown guard** (TTL/budget alarm or a separate
watchdog that deletes the instance) — NEVER inline in an interactive agent turn.
Rationale: an inline trap does not fire if the turn is interrupted mid-execution,
which orphaned a `gtcx-dr-drill-*` instance on 2026-07-03 (caught + deleted, no
final snapshot). Teardown correctness must not depend on the caller staying alive.

## Ephemeral teardown guard (mandatory)

Tag the drill instance at creation with `gtcx:ttl-delete-after=<ISO timestamp>`.
An independent sweep (`platform/scripts/ops/cost-orphan-sweep.sh`, run by
cron/EventBridge) tears down anything past its TTL regardless of whether the
launching process is still alive — this is the required backstop, not an inline
trap. Reference: `docs/governance/regulatory/cost-efficiency-review.md`.
