---
title: 'Fabric control-plane demo pack'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: critical
authority: fabric-os demo readiness
version: 1.0.0
review_cycle: on-change
tags: [fabric-os, demo, daas]
---

# Fabric Control-Plane Demo Pack

Application: control-plane CLI, deployment choreography, and fleet health.

Implementation path: `platform/tools/control-plane/gtcx-ctl.mjs`
Command source: `package.json`
Workflow source: `machine/spec/workflows/e2e-catalog.json`
JTBD source: `machine/ux/jtbd/jtbd-fleet-health-witness.json`
PRD source: `machine/product/prds/PRD-daass-operator-substrate.md`

## Demo 1 - The No-Fake-Deploy Close

Hook: external buyers see that fabric-os refuses to confuse package readiness
with live deployment.

Persona: `platform-operator`. JTBD: `JTBD-fleet-health-witness`. Workflow:
`WF-FLEET-OBS-001`.

Narrative arc: The team has a perfect package score, but a minister asks whether
the live system is truly ready. Fabric shows the package evidence, then runs the
fleet health path and blocks the live ship claim because required services are
still unhealthy. The resolution is trust: the system already knows where the gap
is and refuses a false green.

1. Run `pnpm qasc:repo -- --repo fabric-os --json`.
   - Operator says: "The package is independently assured at 100."
   - Audience sees: QASC, MPR, and SIGNAL at benchmark.
   - Command source: `package.json`
   - Implementation path: `platform/scripts/qasc-repo.mjs`
2. Run `pnpm ship:release -- --manifest machine/ship/releases/REL-FABRIC-DSLC-001/manifest.json --json`.
   - Operator says: "The internal release package is ready."
   - Audience sees: SHIP decision `ready`.
   - Command source: `package.json`
   - Implementation path: `platform/scripts/ship-release.mjs`
3. Run `pnpm daas:fleet:health`.
   - Operator says: "Now we ask the live substrate, not the slide deck."
   - Audience sees: required unhealthy services return non-zero.
   - Implementation path: `platform/tools/scripts/cross-repo-health-probe.mjs`
   - Evidence source: `audit/evidence/cross-repo-health/cross-repo-health-probe-latest.json`

WOW moment: the package is green and the live claim is still withheld. Fabric
does not let operational truth be overruled by presentation pressure.

Seed-data requirements: no DB seed required. Uses current generated QASC/SHIP
witnesses and live or offline-contract fleet health evidence.

Honest prerequisites: QASC/SHIP are offline-contract commands. Fleet health
requires network, DNS, and staging endpoints; if unavailable, label the step
blocked and show the latest witness instead.

## Demo 2 - Handoff To Seal

Hook: a product repo can ask for infra once and receive a traceable seal.

Persona: `sibling-integrator`. JTBD: `JTBD-staging-substrate-ready`. Workflow:
`flow-staging-handoff`.

Narrative arc: A product team cannot own AWS control-plane details, but they
need staging ready for a buyer demo. Fabric starts from the DaaS card, executes
or dry-runs the owned substrate step, then publishes a handoff seal with
evidence. The resolution is a clean boundary: product teams run their prereq
checks, not Terraform.

1. Open the DaaS card for the repo being unblocked.
   - Operator says: "This is the service contract for the consuming repo."
   - Audience sees: owner, action, and current evidence path.
   - Implementation path: `docs/operations/daas/README.md`
2. Run the appropriate staging substrate check or dry run, for example
   `pnpm markets:staging:verify`.
   - Operator says: "Fabric executes from the owner checkout."
   - Audience sees: command output, not a runbook handoff.
   - Command source: `package.json`
   - Implementation path: `platform/scripts/staging/verify-markets-os-staging-chain.mjs`
3. Publish or inspect the outbound coordination seal.
   - Operator says: "The consuming repo gets a linkable witness."
   - Audience sees: durable coordination artifact under fabric-os.
   - Implementation path: `docs/operations/coordination/outbound/README.md`

WOW moment: the system turns a cross-repo blocker into an auditable seal without
making the product team learn the AWS substrate.

Seed-data requirements: no DB seed required. Uses DaaS card records and command
witnesses.

Honest prerequisites: staging verify commands may require AWS, Kubernetes,
secrets, or live endpoints. If credentials are absent, stop at dry-run/readiness
and report the exact blocked command.

## Demo 3 - Rollback Evidence Before Launch

Hook: release evidence is prepared before risk is taken.

Persona: `platform-operator`. JTBD: `JTBD-fleet-health-witness`. Workflow:
`WF-DEPLOY-CHOREO-001`.

Narrative arc: A regulator asks what happens if deployment goes wrong. Fabric
shows that release evidence, runtime smoke, and rollback capture are first-class
commands, not afterthoughts. The resolution is operational confidence: the
control plane can prove what it deployed and how it would reverse.

1. Show the control-plane help with `pnpm ctl -- --help`.
   - Operator says: "This is the bounded operator interface."
   - Audience sees: deploy, evidence, validate, and rollback commands.
   - Command source: `package.json`
   - Implementation path: `platform/tools/control-plane/gtcx-ctl.mjs`
2. Generate a build-only release bundle.
   - Operator says: "We can assemble evidence without pretending a live deploy happened."
   - Audience sees: manifest creation path.
   - Implementation path: `platform/tools/control-plane/generate-release-evidence.mjs`
3. Run `pnpm fabric:cutover:check`.
   - Operator says: "Cutover is checked independently from product claims."
   - Audience sees: readiness witness.
   - Command source: `package.json`
   - Implementation path: `platform/scripts/fabric-cutover-check.mjs`

WOW moment: the release story begins with evidence and rollback posture, not a
button click.

Seed-data requirements: no DB seed required. Use build-only release evidence
with synthetic/demo metadata.

Honest prerequisites: live rollback capture requires a deployed target and
network access. Build-only evidence is not deployment proof.
