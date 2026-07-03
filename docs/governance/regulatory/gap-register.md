---
title: 'GTCX SOC 2 Readiness Gap Register'
status: current
date: 2026-07-03
owner: fabric-os
document_type: gap-register
tier: critical
tags: [fabric-os, governance, regulatory, soc2, gap-register]
review_cycle: quarterly
---

# GTCX SOC 2 Readiness Gap Register

This register aggregates, from the [control matrix](./control-matrix.md), every
criterion whose design status is **`partial`** or **`gap`**, plus the
criteria that are **`designed` for Type I but still require operating time**
(the Type-II-only items). It is the honest backlog to reach a clean readiness
posture.

**Two distinct categories, kept separate throughout:**

- **Design-achievable-now** — the remediation is an artifact or configuration
  that can exist today (a policy, procedure, register, plan, org document). A
  preliminary **Type I** auditor could review it at design.
- **Requires-operating-time (Type II)** — the remediation is evidence that the
  control _operated_ over a period (logs, tickets, review records, restore
  tests). No amount of design work substitutes for elapsed operation.

Nothing marked `partial` or `gap` in the matrix is presented here as designed.
Owners follow the `agent:<role>` model pending escalation to CISO / Legal / Board.

## Part A — `partial` / `gap` rows (design work outstanding)

| ID         | Criterion                        | Current state (matrix)                                                | Remediation (artifact / action)                                                           | Achievable now vs Type II                                           | Owner                    |
| ---------- | -------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------ |
| CC1.1      | Control environment / governance | partial — governance docs + ADR discipline + ownership model exist    | Author board charter, org chart, and HR control statements into the governance policy     | Design-achievable-now (residual: HR controls operating = Type II)   | agent:security-engineer  |
| CC1.2–1.4  | Board oversight, competence      | gap — no control yet                                                  | Governance policy defining board oversight, competence, and accountability (this package) | Design-achievable-now                                               | agent:platform-architect |
| CC2.1      | Communication of controls        | partial — AaaS lane, control matrix, assurance runbook exist          | Formalize internal control-communication in policy; define cadence                        | Design-achievable-now (comms-cadence records = Type II)             | agent:platform-architect |
| CC3.1      | Risk assessment                  | partial — 87 threat models + pen-test scoping                         | Document a risk-assessment methodology and risk register                                  | Design-achievable-now (annual risk-assessment record = Type II)     | agent:security-engineer  |
| CC5.1–5.3  | Control activities               | partial — gate chain + CI validation                                  | Document control activities and map gates to criteria in change-management policy         | Design-achievable-now (change-tickets over time = Type II)          | agent:builder            |
| CC6.2–6.3  | Provisioning / de-provisioning   | partial — IRSA, vault-issued creds, KMS-scoped                        | Access-provisioning / de-provisioning procedure (joiner/mover/leaver SOP)                 | Design-achievable-now (JML logs = Type II)                          | agent:security-engineer  |
| CC7.2–7.4  | Incident response                | partial — 3 IR runbooks exist                                         | Incident-response policy (this package) + complete IR runbook coverage                    | Design-achievable-now (incident post-mortems = Type II)             | agent:security-engineer  |
| CC8.1      | Change management                | partial — conventional commits, CI, gate chain, ADRs                  | Change-management policy formalizing approval and mapping to the gate chain               | Design-achievable-now (change-approval records = Type II)           | agent:builder            |
| CC9.1 (DR) | Risk mitigation / DR             | partial (DR) — Multi-AZ + PITR + backup/multi-region modules designed | Document DR plan and restore runbook                                                      | Design-achievable-now for the plan; **tested DR restore = Type II** | agent:builder            |
| C1.1–1.2   | Confidentiality                  | partial — tenant isolation, KMS, WORM exist                           | Data-classification and confidentiality policy (this package)                             | Design-achievable-now (retention/erasure runs = Type II)            | agent:security-engineer  |

## Part B — `designed` (Type I) but Type-II-only evidence outstanding

These controls are **suitably designed now** per the matrix; the only remaining
work is demonstrating operating effectiveness over the observation period. No
design action is available or required — do not attempt to "close" these before
Type II.

| ID              | Criterion                    | Current state (matrix)                                          | Remediation (Type II evidence)                                   | Achievable now vs Type II                                                                                                 | Owner                    |
| --------------- | ---------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| CC4.1           | Monitoring of controls       | designed — Config rules, Detective, CloudTrail, flow logs       | Continuous-monitoring evidence over the period                   | Requires-operating-time (Type II)                                                                                         | agent:security-engineer  |
| CC6.1           | Logical access               | designed — TradePass auth + guards + RBAC + IAM                 | Quarterly access-review records                                  | Requires-operating-time (Type II)                                                                                         | agent:security-engineer  |
| CC6.7           | Encryption at rest           | designed — RDS KMS on all instances, per-sovereign keys         | Key-rotation cadence evidence                                    | Requires-operating-time (Type II)                                                                                         | agent:security-engineer  |
| CC7.1           | Detection / config baselines | designed — Config rules, Detective, flow logs                   | Monitoring-alert history                                         | Requires-operating-time (Type II)                                                                                         | agent:security-engineer  |
| A1.1–1.2        | Availability                 | designed — Multi-AZ, backups, PITR, deletion-protection, EKS HA | Uptime SLO evidence over the period                              | Requires-operating-time (Type II)                                                                                         | agent:builder            |
| P / Sovereignty | Privacy / sovereignty        | designed (residency) — per-country KMS + af-south-1 residency   | DPA execution (external counterparties) + DSAR process operation | Requires-operating-time (Type II) — note: DSAR _process design_ is achievable now; DPA _execution_ needs external parties | agent:platform-architect |

## What a preliminary (Type I) auditor would find

**Suitably designed (Type I) now.** The technical control substrate is real and
verifiable: encryption in transit (CC6.6) and at rest (CC6.7), boundary/malicious
-code controls (CC6.8), logical access via TradePass + tenant/signed-edge guards +
RBAC + IAM (CC6.1), detection and config baselines (CC4.1, CC7.1), availability
via Multi-AZ + PITR + backups + HA EKS (A1.1–1.2, CC9.1 BCP side), and
data-residency/sovereignty via per-sovereign KMS in af-south-1. These are
verified against live AWS state and committed Terraform (2026-07-03) and would
present as suitably designed at a design review.

**Residual design gaps (must close before a clean Type I).** The **human and
procedural governance layer** is the honest weak point: board oversight and
competence (CC1.2–1.4, currently `gap`), the control environment documentation
(CC1.1), risk-assessment methodology (CC3.1), formalized control-activity and
change-management documentation (CC5.1–5.3, CC8.1), provisioning/de-provisioning
procedures (CC6.2–6.3), the incident-response policy (CC7.2–7.4), the DR plan
(CC9.1 DR side), and the confidentiality/data-classification policy (C1.1–1.2).
Each of these is **design-achievable-now** — they are policies, procedures, and
registers the regulatory package is producing — but until authored they are not
designed and are not presented as such.

**Deferred to Type II (cannot be closed by design).** Operating-effectiveness
evidence — continuous-monitoring history (CC4.1), quarterly access reviews
(CC6.1), key-rotation cadence (CC6.7), alert history (CC7.1), uptime SLO
evidence (A1.1–1.2), a tested DR restore (CC9.1), change/approval and JML logs
(CC8.1, CC6.2–6.3), incident post-mortems (CC7.2–7.4), retention/erasure runs
(C1.1–1.2), and DPA execution (P) — accrues only over an observation period and
is out of reach of any Type I design activity.

**Summary count:** **10 design-achievable-now gaps** (Part A) and **6
Type-II-deferred items** (Part B). Several Part A rows also carry a Type-II tail
(noted inline) once their design artifact exists.

See: [control-matrix.md](./control-matrix.md) ·
[system-description.md](./system-description.md) ·
[soc2-readiness-checklist.md](./soc2-readiness-checklist.md)
