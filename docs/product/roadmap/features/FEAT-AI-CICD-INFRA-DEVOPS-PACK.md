---
featureId: FEAT-AI-CICD-INFRA-DEVOPS-PACK
initiativeId: INIT-GTCX-AI-AGENTIC-OPS
title: 'CI/CD Infra/DevOps Pack for AI workloads'
owner: fabric-os
status: proposed
priority: P0
version: 0.1.0
date: 2026-07-04
updated: 2026-07-04
document_type: prd
tier: product
tags: [aiops, cicd, devops, aws, deployment]
review_cycle: on-change
authority: product-intent
---

# CI/CD Infra/DevOps Pack

## Problem

AI workloads need deployment substrate, secrets, provider access, queues, health
checks, and cost evidence. GitHub billing and private EKS access also mean
production AI deployment cannot depend on fragile GitHub Actions assumptions.

## Intended outcome

FabricOS provides AWS-native AI workload deployment paths:

```text
owner repo image/build artifact
  -> fabric-os deployment contract
  -> CodeBuild/EKS/Argo path
  -> AWS Secrets Manager / ESO
  -> runtime health probe
  -> evidence witness
```

## Scope

In:

- Build/deploy path for AI services and model-serving adapters.
- AWS Secrets Manager / External Secrets binding.
- Bedrock/SageMaker/vLLM runtime wiring.
- Runtime health and cost probes.
- Deployment evidence.
- Non-production cold/warm controls.

Out:

- Business prompts and app-specific AI behavior.
- Direct vendor secret storage in repo files.
- Broad cloud migration beyond approved AWS-first placement.

## Acceptance criteria

- AI profile provisioning fields map to explicit substrate choices.
- Provider runtime secrets are bound through bridge/vault or AWS SM, not files.
- Deployment evidence exists for each activated AI runtime.
- Non-production AI runtime has budget/cold controls.
- Production activation remains Class A when it creates new paid runtime
  capacity.

## Evidence

- `machine/spec/mlops-bridge-contract.json`
- `machine/spec/finops-as-a-service.json`
- `docs/operations/deployment/infra-ai-cost-strategy-2026-06-30.md`
- `audit/evidence/ai-agentic-profile-check-latest.json`
