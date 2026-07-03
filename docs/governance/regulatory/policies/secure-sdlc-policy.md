---
title: 'Secure SDLC Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, soc2, iso27001, sdlc, change-management]
review_cycle: quarterly
---

# Secure SDLC Policy

## Purpose

Define the secure software development lifecycle for GTCX: how changes are
designed, reviewed, tested, gated, and released so that security is built in
rather than inspected on. This policy governs the discipline; the gate chain
and CI substrate below exist and are verifiable now.

## Scope

All GTCX code across the fleet monorepos, their CI pipelines, the shared gate
chain, and the release path to AWS (af-south-1) / EKS.

## Policy statements

1. Architecture and material design decisions are recorded as ADRs before build;
   security-relevant changes carry a threat model.
2. All changes land through pull request; no direct commits to protected
   branches. Commits follow conventional-commit format.
3. Every change passes the automated gate chain — coverage, static analysis,
   security, and build — before merge. A failing gate blocks the merge.
4. Ship gates must be fully green before a release proceeds; partial gate passes
   do not ship.
5. Retired paths, schema parity, execution evidence, and acceptance traceability
   are enforced by the gtcx-os defense gates so that shipped surfaces match their
   contracts and claims map to evidence.
6. Secure-coding, dependency, and secret controls are inherited from the
   Vulnerability Management Policy and run in the same pipeline.

## Implementing controls and evidence

| Control                                                | Evidence path                                                                                                                      | Status                                |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Architecture decision records (design discipline)      | `docs/architecture/decisions/` (1058 ADRs)                                                                                         | designed                              |
| Threat models per security-relevant change             | `**/*threat-model*.md` (87)                                                                                                        | designed                              |
| Fleet validation gate (coverage/static/security/build) | `platform/tools/scripts/validate-all.mjs`                                                                                          | designed                              |
| Ship-gate chain (qasc) — full green required           | qasc gate chain, ship-gates 157/157                                                                                                | designed                              |
| Conventional commits + CI                              | `.github/workflows/ci.yml`, `.github/workflows/`                                                                                   | designed                              |
| gtcx-os defense gates                                  | gtcx-os `pnpm check:defenses` (`check:retired-paths`, `check:schema-parity`, `check:execution-evidence`, `check:acceptance-trace`) | designed (sibling repo)               |
| Penetration-test scoping (pre-release assurance)       | `audit/pen-test-scope-2026.md`                                                                                                     | designed; execution **PLANNED**       |
| Change-approval / PR-review records over time          | PR history, `sops/sop-change-approval.md`                                                                                          | requires operating evidence (Type II) |

## Roles

- **Change author:** owning-repo engineer / agent.
- **Reviewer / approver:** second engineer per branch-protection rules.
- **Gate operation:** agent:builder (CI); fabric-os owns org CI policy.
- **Architecture authority:** agent:platform-architect for ADR acceptance.

## Review cadence

Quarterly, and on any change to the gate chain, branch protection, or CI policy.

## Mapped criteria

- **SOC 2:** CC8.1 (change management — authorization, design, testing,
  approval before deployment), CC5.1–CC5.3 (control activities), CC3.1 (risk in
  design via threat models).
- **ISO 27001 Annex A:** A.8.25 (secure development lifecycle), A.8.26
  (application security requirements), A.8.27 (secure architecture principles),
  A.8.28 (secure coding), A.8.29 (security testing), A.8.30 (outsourced
  development oversight), A.8.31 (separation of environments), A.8.32 (change
  management).
