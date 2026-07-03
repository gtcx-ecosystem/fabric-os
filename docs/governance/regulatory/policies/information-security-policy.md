---
title: 'Information Security Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, isms, soc2, iso27001, policy]
review_cycle: annual
---

# Information Security Policy

## Purpose

This is the umbrella policy of the GTCX Information Security Management System
(ISMS). It states management's intent to protect the confidentiality, integrity,
and availability of the systems and data operated by the GTCX fleet, and it
binds together the subordinate policies and the control matrix that evidence how
that intent is implemented. This is a **design-stage (Type I)** artifact: it
describes controls that exist and are verifiable now, and marks anything not yet
built as a design gap. It makes no claim of certification or operating
effectiveness.

## Scope

Applies to all GTCX fleet production infrastructure in AWS (`af-south-1`), the
EKS clusters and service mesh, the RDS estate, the Terraform-managed control
plane in `deploy/terraform/`, the platform services in gtcx-os, source control,
CI/CD, and the agents and humans who operate them. Sovereign per-country
deployments are in scope.

## Policy statements

1. GTCX maintains an ISMS whose scope, controls, and honest design status are
   recorded in the control matrix and kept current.
2. Security controls are documented before they are relied upon; every control
   asserted as implemented must cite a verifiable evidence path.
3. Access to systems and data follows least privilege and is enforced
   technically, not by convention (see the Access Control Policy).
4. Data is encrypted at rest and in transit using managed keys, with sovereign
   isolation where required (see the Encryption & Key Management Policy).
5. All changes to production reach it only through version control, automated
   gates, and recorded decisions (see the Change Management Policy).
6. Security-relevant activity is logged to tamper-resistant storage and monitored
   for deviation from baseline.
7. Design gaps are tracked openly in the gap register rather than concealed.

## Implementing controls + evidence path

- **Statements 1–2 (ISMS + honesty):** `docs/governance/regulatory/control-matrix.md`
  maps each SOC 2 / ISO 27001 criterion to a control, evidence path, and status;
  `docs/governance/regulatory/soc2-readiness-checklist.md` tracks readiness. Open
  items are carried in `docs/governance/regulatory/gap-register.md`.
- **Statement 3 (access):** guard chain in gtcx-os
  `platform/platforms/platform/services/shared/src/auth/{tenant,signed-edge,tradepass-auth}.guard.ts`
  (link only, Protocol 24); IAM/IRSA in `deploy/terraform/modules/irsa-platform`;
  root MFA enabled (verified 2026-07-03, `iam get-account-summary`). Governed by
  the Access Control Policy.
- **Statement 4 (encryption):** RDS `StorageEncrypted` on all instances; KMS
  modules `deploy/terraform/modules/{kms-signing,kms-sovereign-signing}` and
  per-sovereign key `alias/gtcx-production-sovereign-gh-bog`; TLS forced via
  `rds.force_ssl=1`. Governed by the Encryption & Key Management Policy.
- **Statement 5 (change):** conventional commits, CI in `.github/workflows/`,
  the qasc/ship-gate chain, and 1058 ADRs in `docs/architecture/decisions/`.
  Governed by the Change Management Policy.
- **Statement 6 (logging/monitoring):** CloudTrail (`gtcx-production-cloudtrail-logs`)
  and VPC flow logs (verified 2026-07-03); `deploy/terraform/modules/{config-rules,detective,worm-audit}`.
- **Statement 7 (gap tracking):** `docs/governance/regulatory/gap-register.md`.

## Roles & responsibilities

Control ownership uses the `agent:<role>` model pending escalation to CISO,
Legal, or Board.

- `agent:security-engineer` — owns this policy, the control matrix, and the ISMS
  scope.
- `agent:platform-architect` — owns encryption, key management, and network
  boundary controls.
- `agent:builder` — owns change-management and CI-gate controls.
- Board / CISO (PLANNED — design gap): executive oversight and risk acceptance
  are not yet formally chartered (control matrix CC1.2–1.4 = gap).

## Exceptions

Exceptions require a recorded justification, a compensating control, an expiry
date, and sign-off by the owning `agent:<role>`. Standing exceptions are
reviewed at each cycle. A formal risk-acceptance authority is PLANNED — design
gap.

## Review cadence

Annual, or on material change to scope or the threat landscape. Operating
evidence of the review actually being performed on cadence is Type II and not
yet available.

## Mapped criteria

- **SOC 2:** CC1.1 (control environment), CC2.1 (communication of controls),
  CC5.1–5.3 (control activities). CC1.2–1.4 (board oversight) = PLANNED gap.
- **ISO 27001 Annex A:** A.5.1 (policies for information security), A.5.2–5.4
  (roles, responsibilities, segregation), A.5.35 (independent review of
  information security — Type II).
