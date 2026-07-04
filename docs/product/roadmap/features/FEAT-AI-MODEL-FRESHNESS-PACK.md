---
featureId: FEAT-AI-MODEL-FRESHNESS-PACK
initiativeId: INIT-GTCX-AI-AGENTIC-OPS
title: 'Keeping Models Fresh Pack'
owner: baseline-os
status: proposed
priority: P0
version: 0.1.0
date: 2026-07-04
updated: 2026-07-04
document_type: prd
tier: product
tags: [mlops, model-governance, freshness, baseline-os]
review_cycle: on-change
authority: product-intent
---

# Keeping Models Fresh Pack

## Problem

Model IDs, availability, prices, quality, and provider policies change. Stale
model identifiers or outdated pricing silently break routing and budget
decisions.

## Intended outcome

BaselineOS owns a model freshness loop:

```text
model registry
  -> provider availability smoke
  -> eval/quality signal
  -> stale model blocker
  -> replacement candidate
  -> router update
  -> fleet witness
```

## Scope

In:

- Model registry freshness.
- Provider availability and importability checks.
- Stale ID detection.
- Cost/quality/risk comparison.
- Replacement candidate review.
- AWS-hosted open-model activation readiness.

Out:

- Automatic production model swaps without authority.
- Provider secrets in git.
- Pricing claims without dated evidence.

## Acceptance criteria

- Every routable model has owner, provider, model ID, cost estimate, capability
  metadata, and executable-provider status.
- Non-executable models remain research entries and cannot be selected for live
  routing.
- Provider smoke detects unavailable or renamed models.
- Open-model routes identify whether they execute through Bedrock, SageMaker, or
  vLLM.
- Freshness failures create owner-routed work items.

## Evidence

- `baseline-os/machine/state/mlops-model-governance-register.json`
- `baseline-os/platform/packages/baselineos/src/core/cost-router.ts`
- `baseline-os/audit/evidence/mlops-check-latest.json`
