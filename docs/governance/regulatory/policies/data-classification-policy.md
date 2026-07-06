---
title: 'Data Classification Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags:
  [
    'fabric-os',
    'governance',
    'regulatory',
    'data-classification',
    'confidentiality',
    'sovereignty',
    'soc2',
    'iso27001',
  ]
review_cycle: annual
---

# Data Classification Policy

## Purpose

This policy defines how GTCX classifies information so that protection,
isolation, and residency controls are applied in proportion to sensitivity. It
maps each classification tier to the concrete cryptographic and tenancy controls
that exist in the fabric today, with particular emphasis on sovereign data that
must remain under per-country key control.

This is a **design-stage (Type I)** artifact. It documents controls verifiable
now and does not assert operating effectiveness over time. No "compliant" or
"certified" claim is made.

## Scope

Applies to all data processed by GTCX platforms and the sovereign verification
protocols: application data in RDS, the per-environment audit ledgers, secrets
and keys under KMS, and data at rest and in transit across the af-south-1
service fabric. Every dataset must carry exactly one classification tier.

## Classification tiers

1. **Public** — non-sensitive information intended for open release. No
   confidentiality control required; integrity still applies.
2. **Internal** — operational data whose disclosure would cause limited harm.
   Restricted to authenticated tenants and staff; encrypted at rest.
3. **Confidential** — customer, compliance, and transaction data whose
   disclosure would cause material harm. Requires tenant isolation, encryption
   at rest and in transit, and access restricted by role.
4. **Sovereign-restricted** — data bound to a specific nation's jurisdiction
   (e.g. sovereign verification records). Must be encrypted under a per-country
   KMS key, remain in the designated region, and never be re-keyed outside its
   sovereign key domain.

## Policy statements

1. Every dataset must be assigned one of the four tiers at creation; unlabeled
   data is treated as Confidential by default.
2. Confidential and sovereign-restricted data must be encrypted at rest and in
   transit.
3. Sovereign-restricted data must be encrypted under its own per-country KMS key
   and must reside in the sovereign region (af-south-1 today).
4. Tenant isolation must separate one customer's Confidential data from
   another's; cross-tenant access is denied by default.
5. Classification must drive backup, retention, and logging handling defined in
   the sibling data-retention and logging policies.
6. Reclassification (raising or lowering a tier) must be recorded and approved.

## Implementing controls + evidence path

- **Per-sovereign KMS keys (data residency)** — per-country signing/encryption
  keys, e.g. `alias/gtcx-production-sovereign-gh-bog`;
  `deploy/terraform/modules/kms-sovereign-signing` and `modules/kms-signing`.
  Region pinned to af-south-1 (verified live 2026-07-03).
- **Encryption at rest** — RDS `StorageEncrypted=True` across all instances
  (verified live 2026-07-03).
- **Encryption in transit** — RDS `rds.force_ssl=1` parameter groups
  (`gtcx-{production,staging}-pg-params`); Linkerd mTLS in the mesh.
- **Tenant isolation** — TradePass auth and tenant guards in gtcx-os
  (`.../shared/src/auth/{tenant,signed-edge,tradepass-auth}.guard.ts`).
- **Sovereign / audit segregation** — separate audit database per environment
  (`gtcx-*-audit`) and WORM audit substrate
  (`deploy/terraform/modules/worm-audit`).

## Roles & responsibilities

- `agent:security-engineer` — owns the classification scheme, KMS key domains,
  and encryption enforcement.
- `agent:platform-architect` — owns tenant isolation and data residency design.
- `agent:data-steward` (pending named owner) — owns per-dataset tier assignment
  and reclassification records.

Ownership uses the `agent:<role>` model pending escalation to CISO / Legal.

## Exceptions

Any dataset that cannot meet its tier's controls must be logged in the gap
register with a remediation date and approved by `agent:security-engineer`.
Sovereign-restricted data admits no residency exception.

## Review cadence

Reviewed annually, or on any change to the tier definitions, KMS key topology,
or the introduction of a new sovereign jurisdiction.

## Mapped criteria

- **SOC 2:** C1.1–C1.2 (confidentiality), CC6.1 (logical access), CC6.7
  (encryption at rest), P / privacy-sovereignty.
- **ISO 27001 Annex A:** A.5.12 (classification of information), A.5.34
  (privacy and protection of PII), A.8.10 (information deletion — cross-ref),
  A.8.24 (use of cryptography).

## Type II / PLANNED items flagged

- **Enforcement of tier assignment across all datasets — Type II**, pending
  operating evidence that every dataset is labeled and handled by tier.
- **Data-steward per-dataset labeling process — PLANNED**; role not yet named.
- **DPA execution / DSAR process for sovereign data — Type II / planned** (see
  data-retention policy).
