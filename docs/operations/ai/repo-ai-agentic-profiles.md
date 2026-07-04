---
title: 'Repo AI/agentic profiles'
status: current
date: 2026-07-04
owner: fabric-os
document_type: runbook
tier: critical
tags: ['aiops', 'mlops', 'finops', 'baseline-os', 'bridge-os', 'agile-os']
review_cycle: on-change
authority_class: R
---

# Repo AI/agentic profiles

## Purpose

GTCX needs repo-specific AI profiles for the same reason it needs repo-specific
infra specs: each repo has different workloads, risk, latency, cost, data, and
model requirements. A generic AI strategy cannot answer what to provision,
which model to route to, how much to budget, or what to monitor.

This runbook establishes the FabricOS substrate contract for repo-local AI
profiles.

## Contract

Each repo with AI behavior should carry:

```text
machine/spec/ai-agentic-profile.json
docs/operations/ai-agentic-infra.md
```

The profile must validate against:

```text
fabric-os/machine/spec/ai-agentic-profile.schema.json
```

The fleet contract lives at:

```text
fabric-os/machine/spec/fleet-ai-agentic-profiles.json
```

The operating-pack taxonomy lives at:

```text
fabric-os/machine/spec/ai-agentic-operating-packs.json
```

## Operating packs

| Pack                                | Owner         | Purpose                                                                                                                 |
| ----------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `AI_AGENTIC_PROFILE`                | owner repo    | Repo-specific workloads, task classes, models, budgets, prompts, and observability.                                     |
| `CI_CD_INFRA_DEVOPS`                | `fabric-os`   | Build, deploy, secrets, runtime routes, health probes, and deployment evidence for AI workloads.                        |
| `FLEET_COORDINATION`                | `bridge-os`   | Fleet profile rollups, vault/provider smoke, owner routing, and AI cost manifests.                                      |
| `AI_NATIVE_INTELLIGENCE`            | `baseline-os` | Optimization, industry research, market insight, and AI-native operating-company intelligence loops.                    |
| `MODEL_FRESHNESS`                   | `baseline-os` | Model version freshness, provider availability, eval quality, stale ID blocking, and replacement candidates.            |
| `ENTERPRISE_PERFORMANCE_DEPLOYMENT` | `fabric-os`   | Cost-effective, performant enterprise deployment across APIs, Bedrock, SageMaker, vLLM, queues, caches, and dashboards. |

## Ownership split

| Concern                                                    | Owner         |
| ---------------------------------------------------------- | ------------- |
| Model routing, CostGuard, Inference Spine, per-call ledger | `baseline-os` |
| AWS/Bedrock/SageMaker/vLLM provisioning and evidence       | `fabric-os`   |
| Vault, provider smoke, fleet rollup, AI cost manifest      | `bridge-os`   |
| Roadmap/sprint work items and budget remediation           | `agile-os`    |
| Prompts, workflows, task classes, app acceptance           | owner repo    |

## Required dimensions

Every profile must define:

- AI criticality: none, low, medium, high, critical.
- Workloads: task class, type, risk, latency, expected calls and tokens.
- Model routing: preferred models, fallbacks, allowed/forbidden providers.
- Budget: monthly cap, soft per-request cap, hard per-request cap.
- Provisioning: vector store, queue, Bedrock, SageMaker, vLLM, GPU endpoint.
- Observability: repo/service/environment/tenant/model/provider/taskClass.
- Governance: authority class, review cycle, data sensitivity.

## Operating loop

```text
owner repo profile
  -> fabric-os ai:profiles:check
  -> bridge-os fleet AI profile rollup
  -> baseline-os cost-router / model governance
  -> fabric-os provisioning + observability
  -> agile-os sprint/budget remediation
```

## Activation gates

| Gate                     | Owner       | Rule                                                 |
| ------------------------ | ----------- | ---------------------------------------------------- |
| `profile-present`        | owner repo  | `machine/spec/ai-agentic-profile.json` exists        |
| `profile-valid`          | fabric-os   | validates against profile schema                     |
| `route-through-baseline` | baseline-os | AI calls route through cost-router / Inference Spine |
| `budget-bound`           | bridge-os   | budget appears in fleet AI cost manifest             |
| `provisioning-bound`     | fabric-os   | profile maps to AWS/Bedrock/SageMaker/vLLM substrate |
| `roadmap-bound`          | agile-os    | gaps become sprint/backlog work                      |

## First rollout order

1. `fabric-os` — substrate profile, check, witness.
2. `baseline-os` — router/ledger/model-governance profile.
3. `bridge-os` — fleet rollup/vault/provider-smoke profile.
4. `markets-os` — high-value product workload profile.
5. `compliance-os` — regulated reasoning/evidence profile.
6. `terminal-os` — operator copilot/tool-safety profile.

## Commands

```bash
pnpm ai:profiles:check
pnpm ai:profiles:check:write
```

The write command emits:

```text
audit/evidence/ai-agentic-profile-check-latest.json
```

## Non-goals

- Do not create a second router in FabricOS or BridgeOS.
- Do not put provider secrets in profile files.
- Do not provision one GPU endpoint per repo.
- Do not claim AI cost readiness without per-call repo/task attribution.
