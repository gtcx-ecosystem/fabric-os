---
title: 'operations/runbooks'
status: current
date: 2026-06-16
owner: fabric-os
document_type: runbook
tier: critical
tags: ['documentation', 'operations']
review_cycle: on-change
---

# Runbooks

Operator runbooks — narrative only; machine bindings in `operations/`.

## Current Runbooks

| Runbook                                                                              | Purpose                                                                     |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| [`finops-as-a-service.md`](./finops-as-a-service.md)                                 | Fabric FinOps lane, including CodeBuild/Argo CD cost posture.               |
| [`github-actions-cost-controls.md`](./github-actions-cost-controls.md)               | GitHub Actions guardrails while production CI moves to AWS-owned execution. |
| [`package-registry-continuity.md`](./package-registry-continuity.md)                 | Dual-track package continuity: AWS CodeArtifact internal + new npm account. |
| [`fabric-control-plane-demo-pack.md`](./fabric-control-plane-demo-pack.md)           | External demo stories for the fabric control-plane and deployment surface.  |
| [`fabric-compliance-gateway-demo-pack.md`](./fabric-compliance-gateway-demo-pack.md) | External demo stories for the compliance gateway and MCP surface.           |
| [`fabric-replay-guard-demo-pack.md`](./fabric-replay-guard-demo-pack.md)             | External demo stories for replay protection and offline proof enforcement.  |
| [`fabric-ussd-handler-demo-pack.md`](./fabric-ussd-handler-demo-pack.md)             | External demo stories for low-bandwidth USSD access.                        |
