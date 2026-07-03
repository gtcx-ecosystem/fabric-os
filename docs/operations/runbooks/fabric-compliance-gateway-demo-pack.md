---
title: 'Fabric compliance gateway demo pack'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: critical
authority: fabric-os demo readiness
version: 1.0.0
review_cycle: on-change
tags: [fabric-os, demo, compliance-gateway]
---

# Fabric Compliance Gateway Demo Pack

Application: compliance gateway HTTP API and MCP agent surface.

Implementation path: `platform/tools/compliance-gateway/src/server.mjs`
Implementation path: `platform/tools/compliance-gateway-mcp/src/server.mjs`
Command source: `platform/tools/compliance-gateway/package.json`
Command source: `platform/tools/compliance-gateway-mcp/package.json`
JTBD source: `machine/ux/jtbd/jtbd-security-evidence-path.json`
PRD source: `machine/product/prds/PRD-secas-stack-security.md`

## Demo 1 - The Regulator Asks Once

Hook: a compliance buyer asks a natural-language question and gets a governed,
signed answer path.

Persona: `compliance-buyer`. JTBD: `JTBD-security-evidence-path`. Workflow:
`EXR-003`.

Narrative arc: A regulator asks whether the platform can prove its assurance
position without a manual evidence hunt. The gateway routes the question through
protocol tools and signs the audit path. The resolution is a calm answer with a
traceable chain, not a dashboard dump.

1. Start the gateway locally with a demo token and signing key.
   - Operator says: "This is demo-grade synthetic configuration."
   - Audience sees: service start or test harness.
   - Implementation path: `platform/tools/compliance-gateway/src/server.mjs`
2. POST to `/v1/query` with a seeded question such as "What assurance evidence
   is current for SECaaS?"
   - Operator says: "The user asks in plain language; the system routes."
   - Audience sees: answer, confidence, and tool trace.
   - Route source: `platform/tools/compliance-gateway/src/server.mjs`
3. Inspect `/v1/audit/chain`.
   - Operator says: "The answer was not just text; it joined the audit chain."
   - Audience sees: chain head and record count.
   - Route source: `platform/tools/compliance-gateway/src/server.mjs`

WOW moment: the answer and the evidence posture move together. The system does
not make an unaudited compliance claim.

Seed-data requirements: use demo-grade synthetic prompt data only. No production
customer or regulator data is used.

Honest prerequisites: local demo requires `GATEWAY_TOKEN` and a demo
`AUDIT_SIGNING_KEY_B64`; real providers require network/API credentials. Without
provider keys, use the integration tests as offline-contract proof.

## Demo 2 - Agent Wakes Up Informed

Hook: the agent sees compliance posture before the operator asks.

Persona: `compliance-buyer`. JTBD: `JTBD-security-evidence-path`. Workflow:
`EXR-003`.

Narrative arc: A buyer wants today's exceptions, not a raw event feed. The MCP
server exposes `gtcx://brief/morning` and `gtcx://exceptions/current` as
resources the agent reads on connect. The resolution is intelligence-forward:
the system already figured out what deserves attention.

1. Start the MCP server with `gtcx-compliance-mcp`.
   - Operator says: "This is the agent-native surface."
   - Audience sees: JSON-RPC MCP server ready.
   - Implementation path: `platform/tools/compliance-gateway-mcp/src/server.mjs`
2. Read resource `gtcx://brief/morning`.
   - Operator says: "The agent begins with posture, not a blank prompt."
   - Audience sees: signing, spend, and chain-head summary.
   - Route source: `platform/tools/compliance-gateway-mcp/src/server.mjs`
3. Call tool `gtcx_exceptions`.
   - Operator says: "Routine audit events stay in the chain; only judgment items surface."
   - Audience sees: filtered exception records.
   - Route source: `platform/tools/compliance-gateway-mcp/src/server.mjs`

WOW moment: the MCP resource makes compliance ambient. No sidebar, no manual
dashboard sweep, no raw feed.

Seed-data requirements: synthetic gateway events or test fixtures only.

Honest prerequisites: requires a reachable gateway and `GATEWAY_TOKEN`. Without
those, run `pnpm --filter @gtcx/compliance-gateway-mcp test`.

## Demo 3 - Budget-Aware Intelligence

Hook: intelligence routes by cost and risk without losing the audit trail.

Persona: `platform-operator`. JTBD: `JTBD-fleet-health-witness`. Workflow:
`WF-FABRIC-DEMO-001`.

Narrative arc: An institutional buyer asks how GTCX controls AI spend and model
routing under pressure. The gateway classifies query complexity, uses provider
fallback, and records spend. The resolution is controlled intelligence: the best
model is chosen for the job without making spend invisible.

1. Hit `/v1/providers`.
   - Operator says: "Routing is inspectable."
   - Audience sees: provider list and routing posture.
   - Route source: `platform/tools/compliance-gateway/src/server.mjs`
2. Submit a simple query, then a complex query to `/v1/query`.
   - Operator says: "The system routes differently by complexity."
   - Audience sees: model/provider metadata in the response.
   - Implementation path: `platform/tools/compliance-gateway/src/providers.mjs`
3. Inspect spend with `/v1/brief`.
   - Operator says: "Cost is part of the operating posture."
   - Audience sees: spend vs daily budget.
   - Route source: `platform/tools/compliance-gateway/src/server.mjs`

WOW moment: the product does not ask an operator to choose a model. The system
already routes and explains the choice.

Seed-data requirements: synthetic demo prompts only.

Honest prerequisites: real provider routing needs API keys and network access.
Offline proof is `pnpm --filter @gtcx/compliance-gateway test`.
