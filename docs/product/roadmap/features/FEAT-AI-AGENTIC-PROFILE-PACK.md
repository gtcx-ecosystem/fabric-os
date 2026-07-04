---
featureId: FEAT-AI-AGENTIC-PROFILE-PACK
initiativeId: INIT-GTCX-AI-AGENTIC-OPS
title: 'AI/Agentic Profile Pack'
owner: fabric-os
status: proposed
priority: P0
version: 0.1.0
date: 2026-07-04
updated: 2026-07-04
document_type: prd
tier: product
tags: [aiops, mlops, finops, repo-profile]
review_cycle: on-change
authority: product-intent
---

# AI/Agentic Profile Pack

## Problem

AI needs differ materially by repo. `compliance-os` needs regulated reasoning
and evidence review; `markets-os` needs market signal and trade analysis;
`terminal-os` needs operator command safety; `griot-ai` needs narrative
generation. Without repo-local AI profiles, routing, budget, provisioning, and
monitoring are guesses.

## Intended outcome

Every AI-relevant repo carries a valid local profile:

```text
machine/spec/ai-agentic-profile.json
docs/operations/ai-agentic-infra.md
```

The profile declares workloads, task classes, model preferences, budgets,
observability dimensions, governance, and provisioning needs.

## Scope

In:

- Repo-local AI workload inventory.
- Per-workload task classes, risk class, latency class, expected volume.
- Preferred/fallback model families.
- Per-repo and per-request budget caps.
- Runtime provisioning needs: vector store, queue, Bedrock, SageMaker, vLLM,
  GPU endpoint.
- Observability dimensions: repo, service, environment, tenant, provider, model,
  task class, workflow.
- Governance: authority class, review cadence, data sensitivity.

Out:

- Provider secrets.
- Model router implementation.
- Production GPU activation.

## Acceptance criteria

- `fabric-os` exposes `machine/spec/ai-agentic-profile.schema.json`.
- `fabric-os` exposes `pnpm ai:profiles:check`.
- `fabric-os` starter profile validates.
- Strict mode fails until all required repo profiles exist.
- Profiles declare applicable operating packs.
- Profile rollout order is tracked in the fleet contract.

## Evidence

- `machine/spec/ai-agentic-profile.schema.json`
- `machine/spec/fleet-ai-agentic-profiles.json`
- `audit/evidence/ai-agentic-profile-check-latest.json`
