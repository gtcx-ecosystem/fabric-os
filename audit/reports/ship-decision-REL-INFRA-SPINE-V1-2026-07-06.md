---
title: 'GTCX SHIP release decision — REL-INFRA-SPINE-V1'
status: current
date: 2026-07-06
owner: gtcx.infrastructure/domain
authority: GTCX-SHIP-001
version: 1.0.0
---

# GTCX SHIP Release Decision — REL-INFRA-SPINE-V1

Decision: **incomplete**. Score: **75/100**.

| Pillar            | Required |   Score | Controls at benchmark |
| ----------------- | -------- | ------: | --------------------: |
| sealed            | yes      | 100/100 |                   4/4 |
| hardened          | yes      | 100/100 |                   3/3 |
| institutionalized | no       | 100/100 |                   0/0 |
| provisioned       | yes      |   0/100 |                   0/2 |

## DSLC prerequisite

- Release: REL-FABRIC-DSLC-001
- Decision: ready
- Score: 100/100
- Evidence: `audit/evidence/dslc-release-REL-FABRIC-DSLC-001-latest.json`

## Blockers

- **provisioned:** spec-versioning — control missing
- **provisioned:** surface-feature-versioning — control missing
