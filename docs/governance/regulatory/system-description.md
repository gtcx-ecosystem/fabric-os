---
title: 'GTCX System Description — SOC 2 (§3)'
status: current
date: 2026-07-03
owner: fabric-os
document_type: system-description
tier: critical
tags: [fabric-os, governance, regulatory, soc2, system-description]
review_cycle: quarterly
---

# GTCX System Description

This is the SOC 2 §3-style description of the system in scope for the GTCX
audit. It describes the system as **designed** (Type I / design adequacy). It
does not assert operating effectiveness over a period (Type II); statements of
operating effectiveness are deferred to the [gap register](./gap-register.md)
and the [control matrix](./control-matrix.md), which are the spine this
document is assembled from. Every infrastructure claim below traces to a
control-matrix row verified on 2026-07-03 (live `aws describe` or a committed
artifact) or to a cited ADR / threat model.

## System overview and purpose

GTCX operates a sovereign trade-verification platform for cross-border mineral
and commodity corridors serving the Global South. The system provides
verifiable identity, geolocation attestation, custody, and settlement services
to sovereign trade authorities and their counterparties.

The platform is split into two planes with distinct responsibilities:

- **fabric-os** — the cloud **control plane** and infrastructure-as-a-service
  (AaaS / DaaS / SECaaS) layer. It owns AWS, EKS, Terraform, the data platform,
  the service mesh, deployment choreography, and fleet security assurance. It
  **runs** the trade services but does not define trade protocols.
- **gtcx-os** — the **sovereign corridor services** (CRX, SGX, AGX, the
  sovereign desks, TradePass identity, and Veritas). These execute on the shared
  RDS + EKS estate that fabric-os provisions, one deployment per environment.

Mobile, web, and bot applications are **clients** of these services and are out
of scope for the infrastructure controls described here except as consumers of
authenticated, encrypted edges.

The system runs across three environments — **staging**, **production**, and a
**testnet-pilot** — all applied and hardened on AWS.

## Infrastructure (AWS af-south-1)

All in-scope infrastructure is hosted in AWS region **af-south-1** (Cape Town),
chosen for data-residency alignment with the sovereign corridors served.

- **Compute — EKS.** Three EKS clusters (one per environment) run the corridor
  services with high-availability node groups. Workload identity is bound
  through IRSA (`deploy/terraform/modules/irsa-platform`), and access is
  governed by Kubernetes RBAC.
- **Database — RDS PostgreSQL.** RDS PostgreSQL 16 instances are the system of
  record. Verified account state (2026-07-03): storage is encrypted with KMS on
  all instances, `rds.force_ssl=1` is set on the production and staging parameter
  groups, instances are Multi-AZ, point-in-time recovery is enabled with 30–35
  day backup retention, deletion protection is on, and no instance is publicly
  accessible.
- **Network — VPC.** Private VPCs with security groups and no public database
  exposure. VPC flow logs are captured to dedicated S3 buckets
  (`*-vpc-flow-logs-*`). WAF fronts public edges
  (`deploy/terraform/modules/waf`).
- **Key management — KMS.** KMS provides encryption keys including
  **per-sovereign** keys (for example `alias/gtcx-production-sovereign-gh-bog`)
  and dedicated signing keys (`modules/kms-signing`,
  `modules/kms-sovereign-signing`), giving each sovereign cryptographic
  separation.
- **Object storage / audit — S3.** CloudTrail is delivered to
  `gtcx-production-cloudtrail-logs`; WORM (write-once-read-many) audit retention
  is provisioned through `modules/worm-audit`. Backups are held via
  `modules/backup` (immutable).

Twelve control-oriented Terraform modules implement these controls as code
(config-rules, detective, flow-logs, waf, vpc, worm-audit, backup,
multi-region, kms-signing, kms-sovereign-signing, secrets, vault). Root account
MFA is enabled.

## Software

- **Corridor services.** CRX, SGX, AGX, the sovereign desks, TradePass, and
  Veritas — TypeScript services deployed to EKS, sharing the per-environment
  RDS instance.
- **Data platform (per fabric-os ADR-002).** A one-engine-first data platform on
  RDS PostgreSQL 16: the relational **system of record** (permits, clearances,
  custody, settlements, identity attestations), the **`pgvector`** extension for
  semantic retrieval over protocol artifacts on the same instance, and
  **partitioned time-series** tables for GeoTag location series, SGX/VaultMark
  custody streams, GCI score history, and PvP settlement logs. Keeping all three
  dimensions on the governed RDS instance places them inside backup, KMS, and
  WORM-audit scope (ADR-002).
- **Service mesh.** Linkerd provides mTLS between services in-cluster,
  satisfying encryption-in-transit at the mesh layer alongside RDS forced TLS.
- **Delivery and gates.** Change is delivered through conventional commits, CI
  workflows (`.github/workflows/`), and a validation gate chain
  (`platform/tools/scripts/validate-all.mjs`, gtcx-os `pnpm check:defenses`).

## People and roles

Control ownership currently follows an **`agent:<role>`** model —
`agent:security-engineer`, `agent:platform-architect`, `agent:builder` — pending
escalation of named ownership to CISO, Legal, and Board. This model is honest
about the present operating reality: technical controls are owned and operated
by role-scoped agents, and the human governance layer (board charter, org
chart, HR joiner/mover/leaver controls) is a documented design gap tracked in
the gap register (CC1.1, CC1.2–1.4, CC6.2–6.3). Access to production systems is
mediated by TradePass authentication and IAM/IRSA rather than by shared
credentials.

## Data and data flows

The principal data flow is the sovereign trade corridor: **CRX → SGX → AGX**.
CRX handles counterparty and compliance intake, SGX handles custody and
settlement gateway events, and AGX handles the sovereign exchange settlement.
Identity attestations from TradePass and verification records from Veritas
attach to records as they move along the corridor. Each hop crosses an
authenticated, TLS/mTLS-protected edge and writes to the per-environment RDS
system of record under the relevant sovereign's KMS key.

Data is handled under classification tiers (the confidentiality and data
classification design is being completed in the regulatory package — control
matrix C1.1–1.2). Sovereign records are segregated cryptographically by
per-sovereign KMS keys and logically by tenant isolation guards.

## Trust boundaries

- **Client ↔ edge.** Mobile/web/bot clients reach the platform only through
  authenticated, WAF-fronted, TLS edges. The signed-edge guard
  (`shared/src/auth/signed-edge.guard.ts`) enforces request signing.
- **Tenant ↔ tenant.** The tenant guard (`shared/src/auth/tenant.guard.ts`)
  enforces logical isolation between sovereigns/tenants on the shared estate.
- **Service ↔ service.** Linkerd mTLS and EKS RBAC bound intra-cluster
  communication; TradePass auth (`tradepass-auth.guard.ts`) gates identity.
- **Application ↔ data.** RDS is private (no public accessibility), TLS is
  forced, and data at rest is KMS-encrypted with per-sovereign key separation.
- **Operational ↔ audit.** CloudTrail, VPC flow logs, and WORM audit retention
  form an append-only observation boundary around the operational plane.

Risk at these boundaries is analyzed in **87 threat models**
(`**/*threat-model*.md`) and recorded across **1058 ADRs**
(`docs/architecture/decisions/`).

## Subservice organizations

**AWS is the primary subservice organization.** The system relies on AWS for the
physical and environmental controls of the af-south-1 region, the availability
and durability of RDS, EKS, KMS, and S3, and the correct operation of KMS
cryptographic services. GTCX adopts the **carve-out** posture: AWS's controls
are relied upon and are not described in detail here; the complementary
subservice organization controls (CSOCs) — that AWS maintains physical security,
environmental protection, and infrastructure availability — are assumed and
would be evidenced by AWS's own SOC 2 report at audit time. No other subservice
organization is in scope for the in-scope infrastructure controls.

## Principal service commitments and system requirements

GTCX makes the following principal commitments, each mapped to designed
controls in the control matrix:

- **Sovereignty and data residency.** All in-scope data resides in af-south-1
  with per-sovereign KMS keys and per-sovereign signing (control matrix P /
  Sovereignty — designed for residency; DPA execution and DSAR process deferred).
- **Encryption.** Data is encrypted in transit (RDS forced TLS + Linkerd mTLS,
  CC6.6 — designed) and at rest (RDS KMS encryption on all instances, CC6.7 —
  designed).
- **Availability.** Multi-AZ RDS, PITR with 30–35 day retention,
  deletion-protection, immutable backups, and HA EKS support the availability
  commitment (A1.1–1.2, CC9.1 BCP — designed; DR restore testing deferred to
  Type II).
- **Logical access.** TradePass auth, tenant and signed-edge guards, EKS RBAC,
  and IAM/IRSA govern access (CC6.1 — designed; provisioning/deprovisioning
  procedures partial).
- **Monitoring and detection.** AWS Config rules, Detective, CloudTrail, and VPC
  flow logs provide the detection substrate (CC4.1, CC7.1 — designed; alert and
  monitoring history is Type II evidence).

The residual governance, procedural, and operating-time commitments — the human
control environment, formalized change management, incident post-mortems, and
tested DR — are enumerated honestly in the [gap register](./gap-register.md).
