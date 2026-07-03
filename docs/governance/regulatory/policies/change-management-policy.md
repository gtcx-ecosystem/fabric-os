---
title: 'Change Management Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, isms, soc2, iso27001, change-management, policy]
review_cycle: annual
---

# Change Management Policy

## Purpose

Defines how changes to GTCX fleet production systems are proposed, reviewed,
validated, and recorded so that changes reach production only through controlled,
auditable paths. It documents the change controls that exist today and marks the
records that require operating evidence. This is a **design-stage (Type I)**
artifact and makes no claim of operating effectiveness or certification.

## Scope

Applies to all changes to application code in gtcx-os, infrastructure-as-code in
`deploy/terraform/`, Kubernetes manifests, CI/CD configuration, and the platform
tooling in fabric-os. Covers `af-south-1` production and sovereign
per-country deployments.

## Policy statements

1. All production changes originate from version control; no direct, out-of-band
   changes to production are authorized.
2. Every change is expressed as a conventional commit — `type(scope): subject` —
   so change intent is machine-readable and traceable.
3. No change merges without passing automated validation gates (lint, type,
   test, security, build).
4. Changes progress through the qasc / ship-gate chain before release.
5. Architecturally significant decisions are recorded as durable design records
   (ADRs).
6. Changes are reviewed by an identity other than the author before merge.

## Implementing controls + evidence path

- **Statements 1–2 (version control + conventional commits):** all repos enforce
  conventional-commit format; the format is a stated non-negotiable in
  `.claude/CLAUDE.md`. Commit history in Git is the change record.
- **Statement 3 (automated gates):** CI workflows in `.github/workflows/` and the
  17-gate validator `platform/tools/scripts/validate-all.mjs`; gtcx-os runs
  `pnpm check:defenses` (control matrix CC5.1–5.3, CC8.1). These gates are
  designed and committed; a per-change record showing every merge passed them
  over time **requires operating evidence (Type II)**.
- **Statement 4 (qasc / ship-gate chain):** the qasc/ship-gate chain gates
  release progression. It exists as design; a log of gate outcomes per release is
  Type II.
- **Statement 5 (ADRs):** 1058 architecture decision records in
  `docs/architecture/decisions/` serve as the durable design-record trail
  (control matrix CC1.1).
- **Statement 6 (independent review):** branch/PR review is the intended control.
  Enforced, branch-protected mandatory review with a recorded second approver, and
  retained change-approval records, are PLANNED — design gap; approval-record
  retention **requires operating evidence (Type II)**.

## Roles & responsibilities

Ownership uses the `agent:<role>` model pending escalation to CISO or Legal.

- `agent:builder` — owns this policy, the CI gate chain, and the validator.
- `agent:platform-architect` — owns the qasc/ship-gate release chain and ADR
  discipline.
- `agent:security-engineer` — owns the security gates within CI.
- Change Advisory / release-approval authority (PLANNED — design gap): a named
  human approval body for high-risk changes is not yet chartered.

## Exceptions

Emergency changes (for example, an incident hotfix) may bypass normal
sequencing but must still land in version control, be reconciled through the
gates retroactively, and be recorded with justification and owner sign-off. A
formal emergency-change procedure is PLANNED — design gap.

## Review cadence

Policy reviewed annually or on material change to the CI/CD or release
architecture. Evidence that each change followed this policy over a period is
Type II and not yet available.

## Mapped criteria

- **SOC 2:** CC8.1 (change management — partial), CC5.1–5.3 (control
  activities — partial). Change-approval records = Type II.
- **ISO 27001 Annex A:** A.8.32 (change management), A.8.31 (separation of dev,
  test, production), A.8.25–8.28 (secure development lifecycle). Approval-record
  retention = Type II.
