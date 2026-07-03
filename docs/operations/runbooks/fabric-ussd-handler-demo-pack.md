---
title: 'Fabric USSD handler demo pack'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: critical
authority: fabric-os demo readiness
version: 1.0.0
review_cycle: on-change
tags: [fabric-os, demo, ussd]
---

# Fabric USSD Handler Demo Pack

Application: USSD handler for feature-phone access.

Implementation path: `platform/tools/ussd-handler/src/server.mjs`
Implementation path: `platform/tools/ussd-handler/src/handler.mjs`
Command source: `platform/tools/ussd-handler/package.json`
JTBD source: `machine/ux/jtbd/jtbd-staging-substrate-ready.json`
PRD source: `machine/product/prds/PRD-daass-operator-substrate.md`

## Demo 1 - Producer Gets A Clean Path

Hook: a producer without a smartphone still reaches the trust substrate.

Persona: `sibling-integrator`. JTBD: `JTBD-staging-substrate-ready`. Workflow:
`EXR-001`.

Narrative arc: A producer enters through USSD instead of a web app. The handler
parses either a full dial string or a simple step input and maintains session
state. The resolution is reach: the sovereign workflow does not assume rich
connectivity.

1. Start `pnpm --filter @gtcx/ussd-handler start`.
   - Operator says: "This is the feature-phone entrypoint."
   - Audience sees: server listening.
   - Route source: `platform/tools/ussd-handler/src/server.mjs`
2. POST to `/ussd` with `{"phoneNumber":"+263700000001","text":"*384*1#"}`.
   - Operator says: "The user dials; the system parses."
   - Audience sees: next menu text and session id.
   - Route source: `platform/tools/ussd-handler/src/server.mjs`
3. Continue the session with simple `input`.
   - Operator says: "The flow continues without a web session."
   - Audience sees: deterministic response.
   - Implementation path: `platform/tools/ussd-handler/src/handler.mjs`

WOW moment: a low-bandwidth producer gets a structured compliance path without
installing an app.

Seed-data requirements: synthetic phone number and menu inputs only.

Honest prerequisites: local service only; staging carrier/MNO integration is
outside this repo.

## Demo 2 - Bad Input Stays Calm

Hook: invalid edge requests do not leak internals.

Persona: `sibling-integrator`. JTBD: `JTBD-staging-substrate-ready`. Workflow:
`EXR-001`.

Narrative arc: Edge systems receive malformed payloads. The USSD handler returns
plain JSON errors for missing phone numbers or invalid JSON and never exposes a
stack trace. The resolution is trust through calm failure.

1. POST invalid JSON to `/ussd`.
   - Operator says: "The edge path rejects malformed input."
   - Audience sees: `{ "error": "Invalid JSON" }`.
   - Route source: `platform/tools/ussd-handler/src/server.mjs`
2. POST a valid body without `phoneNumber`.
   - Operator says: "Required identity is enforced."
   - Audience sees: `{ "error": "Missing phoneNumber" }`.
   - Route source: `platform/tools/ussd-handler/src/server.mjs`
3. Run `pnpm --filter @gtcx/ussd-handler test`.
   - Operator says: "The failure modes are regression-tested."
   - Audience sees: integration tests cover the branches.
   - Implementation path: `platform/tools/ussd-handler/tests/server.integration.test.mjs`

WOW moment: the field edge fails safely and legibly; no raw exception becomes
the user experience.

Seed-data requirements: synthetic malformed requests only.

Honest prerequisites: offline-contract test proof is sufficient for this demo.

## Demo 3 - Low Bandwidth Is Observable

Hook: feature-phone access is not a black box.

Persona: `platform-operator`. JTBD: `JTBD-fleet-health-witness`. Workflow:
`WF-FLEET-OBS-001`.

Narrative arc: The system must work in low-bandwidth environments, but operators
still need health signals. The handler exposes `/health` and Prometheus-style
`/metrics`. The resolution is operational visibility without requiring a rich UI.

1. GET `/health`.
   - Operator says: "The edge handler reports store and uptime."
   - Audience sees: JSON health response.
   - Route source: `platform/tools/ussd-handler/src/server.mjs`
2. GET `/metrics`.
   - Operator says: "Sessions and uptime are scrapeable."
   - Audience sees: metrics text.
   - Route source: `platform/tools/ussd-handler/src/server.mjs`
3. Run the server integration test.
   - Operator says: "These endpoints are under test."
   - Audience sees: deterministic proof.
   - Implementation path: `platform/tools/ussd-handler/tests/server.integration.test.mjs`

WOW moment: a field access channel remains observable even when the user has no
smartphone and no dashboard.

Seed-data requirements: no database seed. Uses synthetic local requests.

Honest prerequisites: staging MNO integration, carrier callback URLs, and live
phone testing require external network and partner configuration.
