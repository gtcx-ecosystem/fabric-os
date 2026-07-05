---
id: FEAT-FABRIC-SHIP-PROTOCOL-ROLLOUT
title: FEAT FABRIC SHIP PROTOCOL ROLLOUT
status: current
date: 2026-07-05
owner: fabric-os
productGoalsRef: machine/spec/product-goals.json
features: [FEAT-FABRIC-SHIP-PROTOCOL-ROLLOUT]
---

# PRD — FEAT FABRIC SHIP PROTOCOL ROLLOUT

> Registry-authoritative PRD provisioned by agile-os fleet rollout. Spec ref: `machine/spec/feature-registry/fabric-os-features.json`

## Vision

FEAT FABRIC SHIP PROTOCOL ROLLOUT is a shipped capability in fabric-os traced to the machine feature registry.

## Mission

Deliver and maintain FEAT FABRIC SHIP PROTOCOL ROLLOUT with machine-witnessed acceptance and audit evidence.

## Product goals

| Goal | Metric       | Target | Evidence          |
| ---- | ------------ | ------ | ----------------- |
| G1   | Ship witness | pass   | `audit/evidence/` |

## Target customers

| Segment         | ICP              | Buyer        | Job to be done               |
| --------------- | ---------------- | ------------ | ---------------------------- |
| Fleet operators | fabric-os owners | Product lead | Ship with traceable evidence |

## Competition

| Alternative | Weakness          | Our differentiation             |
| ----------- | ----------------- | ------------------------------- |
| Ad-hoc docs | No registry trace | Registry + machine record chain |

## Value proposition

**For** fabric-os operators **who** need FEAT FABRIC SHIP PROTOCOL ROLLOUT, **our product** delivers the capability **that** runs with witnesses. **Unlike** untraced backlog items, **we** link PRD → registry → machine record.

## GTM

| Motion         | Tier          | Channel       | Proof required     |
| -------------- | ------------- | ------------- | ------------------ |
| Internal fleet | GR-T2-partial | Owner repo CI | `operations:check` |

## Features

1. FEAT-FABRIC-SHIP-PROTOCOL-ROLLOUT — FEAT FABRIC SHIP PROTOCOL ROLLOUT

## Success metrics

- Primary: registry + PRD + machine record alignment
- Secondary: audit witness current
- Guardrails: no ship claim without run-path evidence

## Non-goals

- Cross-repo implementation from agile-os hub session

## Milestones

| Milestone | Shippable outcome                         | PRD status |
| --------- | ----------------------------------------- | ---------- |
| M1        | FEAT FABRIC SHIP PROTOCOL ROLLOUT shipped | current    |
