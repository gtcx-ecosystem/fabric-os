---
featureId: FEAT-AI-FLEET-COORDINATION-PACK
initiativeId: INIT-GTCX-AI-AGENTIC-OPS
title: 'Fleet Coordination Pack for AI profiles and cost manifests'
owner: bridge-os
status: proposed
priority: P0
version: 0.1.0
date: 2026-07-04
updated: 2026-07-04
document_type: prd
tier: product
tags: [aiops, bridge-os, fleet, vault, cost]
review_cycle: on-change
authority: product-intent
---

# Fleet Coordination Pack

## Problem

Repo-local profiles only become operational when rolled up into fleet evidence.
BridgeOS needs a durable view of which repos have profiles, which providers and
secrets are available, where budget risk exists, and which owner should act
next.

## Intended outcome

BridgeOS owns the fleet coordination layer:

```text
repo ai-agentic-profile.json files
  -> bridge-os repo-ai-profiles rollup
  -> provider/vault smoke
  -> ai-cost-manifest
  -> owner-routed blockers
  -> agile/fabric/baseline handoffs
```

## Scope

In:

- Fleet profile discovery.
- Vault-backed provider availability checks.
- AI cost manifest by repo/platform/service/task class.
- Owner routing for missing or invalid profiles.
- Coordination handoffs into AgileOS.

Out:

- Model routing decisions.
- Runtime infrastructure provisioning.
- Product prompt ownership.

## Acceptance criteria

- BridgeOS can list all required repo AI profiles.
- Missing profile blockers are assigned to owner repos.
- Provider smoke does not print secrets.
- Fleet AI cost manifest is fresh and consumed by FabricOS checks.
- Coordination output references the same operating pack IDs as FabricOS.

## Evidence

- `bridge-os/machine/spec/repo-ai-profiles.json`
- `bridge-os/machine/ci/ai-cost-manifest-latest.json`
- `bridge-os/machine/ci/aiops-fleet-latest.json`
