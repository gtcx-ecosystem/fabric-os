---
title: 'Logging & Monitoring Policy'
status: current
date: 2026-07-03
owner: fabric-os
document_type: policy
tier: critical
tags: [fabric-os, governance, regulatory, logging, monitoring, detection, soc2, iso27001]
review_cycle: annual
---

# Logging & Monitoring Policy

## Purpose

This policy defines how GTCX captures, protects, and monitors activity across its
service fabric so that access, configuration change, and network flow are
recorded and reviewable. It documents the monitoring control set that exists
today and states which continuous-monitoring behaviors still require operating
evidence.

This is a **design-stage (Type I)** artifact. It documents controls verifiable
now and does not assert operating effectiveness over time. No "compliant" or
"certified" claim is made.

## Scope

Applies to control-plane and data-plane activity in the af-south-1 AWS
environment: API and management-event logging, network flow logging, AWS
configuration baselines, security investigation tooling, and the immutable audit
store managed in `fabric-os`. Application-level audit records feed the same
immutable ledger described in the data-retention policy.

## Policy statements

1. **Management-event logging.** All AWS API and management activity must be
   captured by an account-level trail and delivered to a durable log store.
2. **Network flow logging.** VPC network flows must be logged to support
   detection and forensic reconstruction.
3. **Configuration baselines.** Resource configuration must be continuously
   evaluated against baseline rules so drift and misconfiguration are visible.
4. **Security investigation.** Behavioral and relationship analysis tooling must
   be available to investigate suspicious activity.
5. **Audit immutability.** Security-relevant audit records must land in a
   write-once (WORM) store so they cannot be altered after the fact.
6. **Log protection.** Log stores must restrict access and preserve integrity;
   logs are classified at least Internal, and security logs Confidential.
7. **Continuous review.** Alerts and monitoring findings must be reviewed on a
   defined cadence; review-cadence evidence is required before continuous
   monitoring is asserted as operating.

## Implementing controls + evidence path

- **Management-event logging** — CloudTrail delivering to the
  `gtcx-production-cloudtrail-logs` bucket (verified live 2026-07-03).
- **Network flow logging** — VPC flow logs to `*-vpc-flow-logs-*` buckets;
  `deploy/terraform/modules/flow-logs`.
- **Configuration baselines** — AWS Config rules,
  `deploy/terraform/modules/config-rules`.
- **Security investigation** — Amazon Detective,
  `deploy/terraform/modules/detective`.
- **Immutable audit store** — `deploy/terraform/modules/worm-audit` (write-once)
  plus the per-environment audit databases (`gtcx-*-audit`).
- **Boundary controls generating events** — WAF, VPC, and security groups
  (`deploy/terraform/modules/{waf,vpc}`).

## Roles & responsibilities

- `agent:security-engineer` — owns the trail, Config rules, Detective, WORM
  audit store, and alert review.
- `agent:platform-architect` — owns flow logging and log-store durability.
- `agent:builder` — owns application-level audit emission into the ledger.

Ownership uses the `agent:<role>` model pending escalation to CISO / SOC lead.

## Exceptions

Any environment lacking a required log source must be recorded in the gap
register with a remediation date and approved by `agent:security-engineer`.
Testnet-pilot may run a reduced monitoring set where explicitly documented.

## Review cadence

Reviewed annually, or on any change to the log sources, retention of log stores,
or the monitoring toolset.

## Mapped criteria

- **SOC 2:** CC4.1 (monitoring of controls), CC7.1 (detection / config
  baselines), CC7.2 (anomaly monitoring), CC6.1 (logical access — access logs),
  CC6.8 (boundary / malicious-code detection).
- **ISO 27001 Annex A:** A.8.15 (logging), A.8.16 (monitoring activities),
  A.5.35 (independent review of information security).

## Type II / PLANNED items flagged

- **Continuous-monitoring evidence — Type II.** Log sources and rules are
  designed and live; alert-review cadence and monitoring-alert history require
  operating records.
- **Alert / incident history — Type II**, pending accumulated detection and
  response records.
