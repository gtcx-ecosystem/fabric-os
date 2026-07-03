---
title: 'SOP — Change Approval'
status: current
date: 2026-07-03
owner: fabric-os
document_type: sop
tier: operating
tags: [fabric-os, governance, regulatory, sop, change-management, soc2]
review_cycle: quarterly
---

# SOP — Change Approval

## Purpose

Ensure every production-affecting change is authorized, reviewed, tested, and
gate-passed before it ships, and that an approval record exists. Operationalizes
the Secure SDLC Policy. Supports CC8.1 / A.8.32.

## Trigger / cadence

Per change — every pull request targeting a protected branch that affects
production code, infrastructure, or configuration.

## Prerequisites

- Branch protection enabled on the target branch (review required, no direct
  push).
- Green CI available: fleet validation gate and the qasc ship-gate chain.
- Recorded PR approvals are Type II evidence; this SOP defines the procedure.

## Step-by-step procedure

1. Author opens a PR with a conventional-commit title (`type(scope): subject`)
   and a description of intent, risk, and rollback.
2. For architecture- or security-relevant changes, link the ADR
   (`docs/architecture/decisions/`) and threat model.
3. Run the fleet validation gate:
   `node platform/tools/scripts/validate-all.mjs` — all gates must pass.
4. Confirm the ship-gate chain is fully green (qasc, ship-gates 157/157) and, for
   surfaces under gtcx-os, that defense gates pass
   (`pnpm check:defenses` — retired-paths, schema-parity, execution-evidence,
   acceptance-trace).
5. A second engineer reviews and approves; the author may not self-approve
   production changes.
6. On approval and green gates, merge. CI records the passing run and the
   approving reviewer.
7. For infrastructure changes, run `terraform plan` for the target environment
   and attach the plan to the PR before apply.
8. Post-merge, confirm deployment health (smoke/probe) and note the release in
   the change record.

## Evidence produced

The PR itself — approver identity, gate results, and merge commit SHA — is the
change-approval record, retained in Git/CI history and summarized under
`audit/evidence/change-approvals-YYYY-QN.json` when sampled. This is **Type II
operating evidence** accrued on every change.

## Owner

fabric-os owns org CI/change policy (agent:builder); reviewing engineer per
branch-protection rules is the approving authority. Class S changes (prod
secrets, sovereign, force-push) require named escalation.
