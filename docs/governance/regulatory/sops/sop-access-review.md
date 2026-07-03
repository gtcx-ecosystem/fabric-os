---
title: 'SOP — Access Review'
status: current
date: 2026-07-03
owner: fabric-os
document_type: sop
tier: operating
tags: [fabric-os, governance, regulatory, sop, access-review, soc2]
review_cycle: quarterly
---

# SOP — Access Review

## Purpose

Verify that logical access to GTCX production systems (AWS IAM, EKS RBAC, IRSA
workload identities, and the application guard chain) remains least-privilege
and matches current personnel and workloads. Supports CC6.1–CC6.3 / A.8.2.

## Trigger / cadence

Quarterly, and on any joiner/mover/leaver event affecting production access.

## Prerequisites

- Read access to the target AWS account (af-south-1) and EKS clusters.
- Current authoritative roster from the bridge-os HROps workforce registry.
- This procedure describes the design; recorded runs are Type II evidence.

## Step-by-step procedure

1. Pull the human/role roster of record from the HROps registry
   (`agile-os/machine/spec/hrops-workforce-registry.json`).
2. Enumerate IAM principals and attached policies:
   `aws iam list-users`, `aws iam list-roles`, and for each,
   `aws iam list-attached-user-policies` / `list-attached-role-policies`.
3. Enumerate workload identities (IRSA) against
   `deploy/terraform/modules/{irsa-platform,audit-flush-irsa}` and confirm each
   maps to a live workload.
4. Enumerate cluster access: `kubectl get rolebindings,clusterrolebindings -A`
   against `deploy/kubernetes/base/rbac/`.
5. Confirm the application guard chain is enforced on protected routes
   (gtcx-os `shared/src/auth/{tenant,signed-edge,tradepass-auth}.guard.ts`).
6. Verify root/privileged MFA: `aws iam get-account-summary`
   (`AccountMFAEnabled=1`).
7. For each principal, mark keep / modify / revoke against the roster. Flag any
   principal with no matching person or workload.
8. File revocation/modification change tickets for every flagged item; execute
   through the normal change process (see SOP — Change Approval).
9. Record reviewer, date, principals reviewed, and dispositions in the evidence file.

## Evidence produced

Access-review record listing principals, dispositions, and remediation tickets,
committed under `audit/evidence/access-review-YYYY-QN.json`. This record is
**Type II operating evidence** produced each time the SOP is run.

## Owner

fabric-os SecOps (agent:security-engineer), escalating to CISO for revocation
disputes.
