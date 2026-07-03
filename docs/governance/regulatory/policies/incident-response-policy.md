---
title: 'Incident Response Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, soc2, iso27001, incident-response]
review_cycle: quarterly
---

# Incident Response Policy

## Purpose

Establish how GTCX detects, triages, contains, eradicates, recovers from, and
learns from security incidents across the fleet. This policy is the governance
layer over the operating runbooks; it does not restate them. It is a
design-stage (Type I) artifact — it defines the required process. Records of
incidents handled under it are Type II evidence and accrue over time.

## Scope

All GTCX production and staging systems on AWS (af-south-1), the EKS clusters,
data stores, and the product repos that route findings to the fabric-os SecOps
lane. Covers security incidents (confidentiality/integrity/availability) and
privacy/data-residency events.

## Policy statements

1. Every suspected security event is triaged against the severity matrix and
   assigned an owner within the defined SLA. Severity, SLA, and escalation are
   governed by the CSIRT operating model — this policy does not duplicate them.
2. Incidents are classified SEV-1 through SEV-4. SEV-1 requires founder and
   bridge program-office notification; Class S events (legal countersign,
   vendor SOW, sovereign) follow parallel sovereign gates, not a repo freeze.
3. Containment precedes eradication; evidence is preserved (WORM audit trail,
   CloudTrail) before remediation where feasible.
4. Every SEV-1/SEV-2 incident produces a blameless post-incident review and, if
   new friction is found, an update to the security-friction register.
5. Breaches with privacy/residency impact trigger the notification assessment
   defined in the data/privacy governance package (regulatory + contractual
   timelines). Notification decisions are a Class S gate.
6. IR readiness is exercised on a defined drill cadence, not assumed.

## Implementing controls and evidence

| Control                                                        | Evidence path                                                                                         | Status                                |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------- |
| CSIRT operating model (roles, SLA, escalation, rotation)       | `docs/operations/secas/csirt-operating-model.md`                                                      | designed                              |
| IR runbook (detect→contain→eradicate→recover procedures)       | `docs/operations/secas/runbooks/incident-response.md`                                                 | designed                              |
| SOC operations plan (L2→L3 maturity, monitoring)               | `docs/operations/runbooks/soc-operations.md`                                                          | designed                              |
| Alert runbooks (per-alert triage, 60-second identify)          | `docs/operations/runbooks/audit-dr/alerts.md`                                                         | designed                              |
| Detection substrate (Config, Detective, CloudTrail, flow logs) | `deploy/terraform/modules/{config-rules,detective,flow-logs}`; live `gtcx-production-cloudtrail-logs` | designed                              |
| Immutable evidence store                                       | `deploy/terraform/modules/worm-audit`                                                                 | designed                              |
| Drill witness + tabletop cadence                               | `audit/evidence/secas-ir-drill-*.json`                                                                | requires operating evidence (Type II) |
| Incident post-mortems                                          | per-incident PIR records                                                                              | requires operating evidence (Type II) |

SIEM ingest and on-call paging are the L3 uplift (`soc-operations.md`,
WC-SECOPS-007) and are marked **PLANNED** until vendor selection completes.

## Roles

- **Incident commander:** fabric-os SecOps on-call (SECAS-S4-01).
- **Fleet coordination:** bridge-os platform-architect persona.
- **Product-repo security engineer:** first responder for SEV-3/SEV-4 in owning repo.
- **Class S authority:** founder / legal for notification and vendor gates.

## Review cadence

Quarterly, and on any SEV-1 or material process change. Drill cadence:
quarterly tabletop, annual purple-team exercise (SECAS-S5).

## Mapped criteria

- **SOC 2:** CC7.2, CC7.3, CC7.4, CC7.5 (incident detection, response,
  recovery, remediation), CC2.3 (communication of incidents).
- **ISO 27001 Annex A:** A.5.24, A.5.25, A.5.26, A.5.27, A.5.28 (information
  security incident management, assessment, response, learning, evidence
  collection).
