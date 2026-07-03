---
title: 'Fabric replay guard demo pack'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: critical
authority: fabric-os demo readiness
version: 1.0.0
review_cycle: on-change
tags: [fabric-os, demo, replay-guard]
---

# Fabric Replay Guard Demo Pack

Application: replay protection API for offline signed-request integrity.

Implementation path: `platform/tools/replay-protection/src/server.mjs`
Command source: `platform/tools/replay-protection/package.json`
JTBD source: `machine/ux/jtbd/jtbd-fleet-health-witness.json`
PRD source: `machine/product/prds/PRD-daass-operator-substrate.md`
Seed path: `deploy/migrations/seeds/demo/001_fabric_external_demo_replay_events.sql`

## Demo 1 - Offline Capture Is Accepted Once

Hook: a field event captured offline can be accepted later without weakening
sovereign audit posture.

Persona: `platform-operator`. JTBD: `JTBD-fleet-health-witness`. Workflow:
`WF-FLEET-OBS-001`.

Narrative arc: A producer captures evidence with unstable connectivity. Replay
guard validates the envelope, nonce, timestamp, and signature contract before
the event moves downstream. The resolution is trust at the edge: offline does
not mean unverifiable.

1. Start replay guard locally.
   - Operator says: "This is the edge trust service."
   - Audience sees: `/health` healthy.
   - Route source: `platform/tools/replay-protection/src/server.mjs`
2. POST a valid signed fixture to `/v1/replay/verify`.
   - Operator says: "The first envelope is accepted."
   - Audience sees: accepted result and metrics increment.
   - Route source: `platform/tools/replay-protection/src/server.mjs`
3. Query `/metrics`.
   - Operator says: "Acceptance is observable."
   - Audience sees: replay counters.
   - Route source: `platform/tools/replay-protection/src/server.mjs`

WOW moment: the system accepts delayed offline proof only after cryptographic
and freshness checks.

Seed-data requirements: demo rows are in
`deploy/migrations/seeds/demo/001_fabric_external_demo_replay_events.sql`; live
API proof uses test fixtures from `platform/tools/replay-protection/tests/helpers/jwt-fixture.mjs`.

Honest prerequisites: local service can run without Redis in development.
Production mode requires Redis.

## Demo 2 - Duplicate Authority Is Refused

Hook: the same authority cannot be replayed into downstream settlement.

Persona: `platform-operator`. JTBD: `JTBD-fleet-health-witness`. Workflow:
`WF-FLEET-OBS-001`.

Narrative arc: The audience sees a valid envelope accepted once, then the exact
same nonce attempted again. Replay guard rejects the duplicate before any
downstream service has to decide. The resolution is a hard invariant: one
authority, one acceptance.

1. Submit the accepted demo nonce.
   - Operator says: "First use is valid."
   - Audience sees: `REPLAY_OK`.
   - Implementation path: `platform/tools/replay-protection/src/verifier.mjs`
2. Submit the same nonce again.
   - Operator says: "The second use is refused."
   - Audience sees: `REPLAY_NONCE` or equivalent rejection.
   - Implementation path: `platform/tools/replay-protection/src/store/memory-nonce-store.mjs`
3. Show seeded audit rows.
   - Operator says: "The demo database story contains both acceptance and refusal."
   - Audience sees: synthetic accepted/rejected pair.
   - Seed path: `deploy/migrations/seeds/demo/001_fabric_external_demo_replay_events.sql`

WOW moment: the duplicate path fails because the invariant is enforced in code,
not because an operator noticed it later.

Seed-data requirements: demo-grade synthetic `replay.accepted` and
`replay.rejected` rows only.

Honest prerequisites: DB seed requires `DATABASE_URL` and prior migrations. API
proof can run through package tests.

## Demo 3 - Production Fails Closed

Hook: production will not silently downgrade replay safety.

Persona: `security-operator`. JTBD: `JTBD-security-evidence-path`. Workflow:
`EXR-003`.

Narrative arc: A buyer asks what happens when Redis is missing in production.
Replay guard refuses traffic instead of falling back to memory nonce storage.
The resolution is security maturity: unsafe convenience is blocked.

1. Run the production fail-closed test.
   - Operator says: "This proves the failure mode without touching production."
   - Audience sees: test expects 503 when Redis is unavailable.
   - Implementation path: `platform/tools/replay-protection/tests/production-fail-closed.test.mjs`
2. Inspect runtime policy.
   - Operator says: "The rule is explicit."
   - Audience sees: production traffic block reason.
   - Implementation path: `platform/tools/replay-protection/src/runtime-policy.mjs`
3. Show server bootstrap.
   - Operator says: "The production path asks Redis first."
   - Audience sees: production store selection.
   - Route source: `platform/tools/replay-protection/src/server.mjs`

WOW moment: the product would rather block a transaction than accept a replay
risk.

Seed-data requirements: none; this is offline-contract test evidence.

Honest prerequisites: no production environment is touched. Real production
proof requires deployed Redis and live service health.
