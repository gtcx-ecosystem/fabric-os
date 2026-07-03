---
title: 'Access Control Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, isms, soc2, iso27001, access-control, policy]
review_cycle: annual
---

# Access Control Policy

## Purpose

Defines how logical access to GTCX fleet systems and data is granted, enforced,
and constrained to least privilege. It documents the technical access controls
that exist today and marks the procedural controls that require operating
evidence. This is a **design-stage (Type I)** artifact; it makes no claim of
operating effectiveness and no claim of certification.

## Scope

Applies to the platform services in gtcx-os, the AWS account and IAM/IRSA
identities, the EKS clusters, the RDS estate, secrets and vault-issued
credentials, and every human or agent identity that can reach production in
`af-south-1`, including sovereign per-country deployments.

## Policy statements

1. Access is granted on least privilege — identities receive only the scope
   required for their function.
2. Application and edge requests are authenticated and authorized at the service
   boundary before any tenant data is reached.
3. Tenant isolation is enforced so that one tenant's identity cannot reach
   another tenant's data.
4. Workload-to-AWS access uses scoped, short-lived, per-service credentials
   rather than shared long-lived keys.
5. Privileged and root access requires multi-factor authentication.
6. Access rights are reviewed on a defined cadence and revoked on role change or
   departure.

## Implementing controls + evidence path

- **Statements 1–3 (least privilege, boundary auth, tenant isolation):** the
  guard chain in gtcx-os (link only, Protocol 24 — do not copy code):
  `platform/platforms/platform/services/shared/src/auth/tradepass-auth.guard.ts`
  (identity/authentication), `.../tenant.guard.ts` (tenant isolation), and
  `.../signed-edge.guard.ts` (signed edge-request verification). EKS RBAC in
  `deploy/kubernetes/base/rbac/` complements cluster-level authorization
  (control matrix CC6.1 = designed).
- **Statement 4 (scoped provisioning):** IRSA in
  `deploy/terraform/modules/irsa-platform` binds pod service accounts to scoped
  IAM roles; secret and credential issuance in
  `deploy/terraform/modules/{secrets,vault}` provides vault-issued, KMS-scoped
  credentials (control matrix CC6.2–6.3 = partial; joiner/mover/leaver logs are
  Type II).
- **Statement 5 (MFA):** root MFA enabled, verified 2026-07-03 via
  `iam get-account-summary` (`AccountMFAEnabled=1`). Enforced MFA for all IAM
  principals and an SSO/identity-provider integration are PLANNED — design gap;
  only root MFA is verified today.
- **Statement 6 (access review + revocation):** the technical substrate for
  scoped, revocable access exists (IRSA, vault). A performed quarterly
  access-review record, and joiner/mover/leaver de-provisioning logs, **require
  operating evidence (Type II)** and are not yet available. A documented review
  procedure is PLANNED — design gap.

## Roles & responsibilities

Ownership uses the `agent:<role>` model pending escalation to CISO or Legal.

- `agent:security-engineer` — owns this policy, the guard-chain enforcement
  model, IAM/MFA posture, and the access-review procedure.
- `agent:platform-architect` — owns IRSA, vault, and secrets provisioning
  design.
- `agent:builder` — owns EKS RBAC manifests.
- Approving authority for privileged grants (PLANNED — design gap): a named
  human authority above `agent:<role>` is not yet chartered.

## Exceptions

Temporary elevated or break-glass access requires a recorded justification, a
compensating control (for example, enhanced logging via CloudTrail), an expiry,
and owner sign-off. Break-glass account procedures are PLANNED — design gap.

## Review cadence

Policy reviewed annually or on change to the access architecture. The recurring
access-review activity itself is quarterly by design but its execution is Type II
evidence not yet available.

## Mapped criteria

- **SOC 2:** CC6.1 (logical access — designed), CC6.2–6.3 (provisioning /
  de-provisioning — partial). Access-review and JML records = Type II.
- **ISO 27001 Annex A:** A.8.2 (privileged access rights), A.8.3 (information
  access restriction), A.5.15 (access control), A.5.16 (identity management),
  A.5.18 (access rights review — Type II).
