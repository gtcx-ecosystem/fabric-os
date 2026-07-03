---
title: 'Encryption & Key Management Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, isms, soc2, iso27001, encryption, key-management, policy]
review_cycle: annual
---

# Encryption & Key Management Policy

## Purpose

Defines how GTCX protects data at rest and in transit through cryptography, and
how the keys that underpin that protection are managed, scoped, and isolated per
sovereign. It documents the encryption controls that exist and are verifiable
today and marks key-lifecycle activities that require operating evidence. This is
a **design-stage (Type I)** artifact; it makes no claim of operating
effectiveness or certification.

## Scope

Applies to all GTCX fleet data stores (the RDS estate), signing operations,
secrets, network transport in `af-south-1`, and sovereign per-country
deployments that require key isolation.

## Policy statements

1. Data at rest in managed data stores is encrypted using KMS-managed keys.
2. Data in transit to data stores and between services is encrypted with TLS /
   mTLS; unencrypted connections are refused.
3. Signing and sovereign cryptographic operations use dedicated, per-purpose KMS
   keys managed as infrastructure-as-code.
4. Sovereign deployments use per-country key isolation so cryptographic material
   does not cross sovereign boundaries.
5. Secrets and credentials are stored in managed secret stores, never in source
   or configuration.
6. Keys are rotated on a defined cadence and access to key material is least
   privilege.

## Implementing controls + evidence path

- **Statement 1 (encryption at rest):** RDS `StorageEncrypted=True` on all
  instances, verified 2026-07-03 (control matrix CC6.7). Backing keys are
  KMS-managed.
- **Statement 2 (encryption in transit):** `rds.force_ssl=1` on the production
  and staging parameter groups (`gtcx-{production,staging}-pg-params`), verified
  2026-07-03, forcing TLS to the database and refusing plaintext connections;
  Linkerd mTLS provides service-to-service transport encryption (control matrix
  CC6.6).
- **Statement 3 (signing keys as IaC):** `deploy/terraform/modules/kms-signing`
  and `deploy/terraform/modules/kms-sovereign-signing` define the signing and
  sovereign-signing keys as version-controlled infrastructure.
- **Statement 4 (sovereign key isolation):** per-sovereign key
  `alias/gtcx-production-sovereign-gh-bog` and the `kms-sovereign-signing` module
  provide per-country isolation, aligned to data residency in `af-south-1`
  (control matrix Privacy / Sovereignty = designed for residency).
- **Statement 5 (secrets management):** `deploy/terraform/modules/secrets` and
  `deploy/terraform/modules/vault` provide managed secret storage and
  vault-issued, KMS-scoped credentials (control matrix CC6.2–6.3). Additional
  key-protected audit storage exists via `deploy/terraform/modules/worm-audit`.
- **Statement 6 (rotation + key access):** key access is scoped through the KMS
  modules above. A defined automatic rotation cadence (for example, annual KMS
  key rotation and periodic signing-key roll) is **PLANNED — design gap**;
  rotation is not verified as enabled. Evidence that keys were actually rotated
  on cadence **requires operating evidence (Type II)** (control matrix CC6.7 Type
  II column: key-rotation cadence evidence).

## Roles & responsibilities

Ownership uses the `agent:<role>` model pending escalation to CISO or Legal.

- `agent:platform-architect` — owns this policy, the KMS modules, key scoping,
  and the sovereign isolation design.
- `agent:security-engineer` — owns TLS/mTLS enforcement, secrets posture, and the
  rotation-cadence design.
- `agent:builder` — owns applying and validating the Terraform key modules.
- Key custodian / dual-control authority (PLANNED — design gap): a named human
  custodian model for high-value signing keys is not yet chartered.

## Exceptions

Any data store or transport path that cannot meet encryption requirements needs a
recorded justification, a compensating control, an expiry, and owner sign-off.
Exceptions to key isolation across sovereign boundaries are not permitted.

## Review cadence

Policy reviewed annually or on change to the cryptographic architecture. Key
rotation, once a cadence is defined, produces Type II evidence not yet available.

## Mapped criteria

- **SOC 2:** CC6.6 (encryption in transit — designed), CC6.7 (encryption at
  rest — designed), CC6.1 (key access). Rotation cadence = Type II; automatic
  rotation = PLANNED gap.
- **ISO 27001 Annex A:** A.8.24 (use of cryptography), A.5.33 (protection of
  records), A.8.10 (information deletion), A.5.34 (privacy and protection of PII
  — sovereign residency). Key-rotation records = Type II.
