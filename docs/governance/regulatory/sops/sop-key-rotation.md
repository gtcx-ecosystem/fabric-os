---
title: 'SOP — Key Rotation'
status: current
date: 2026-07-03
owner: fabric-os
document_type: sop
tier: operating
tags: [fabric-os, governance, regulatory, sop, kms, key-rotation, soc2]
review_cycle: quarterly
---

# SOP — Key Rotation

## Purpose

Rotate cryptographic keys managed in AWS KMS — including per-sovereign signing
keys — so that key material is refreshed on a defined cadence and rotation is
evidenced. Supports CC6.7 / A.8.24.

## Trigger / cadence

Annual scheduled rotation per key, and on demand after suspected compromise,
personnel change with key access, or a Class S security event.

## Prerequisites

- KMS admin access to the af-south-1 account.
- Inventory of managed keys from `deploy/terraform/modules/{kms-signing,
kms-sovereign-signing}` and the sovereign aliases
  (e.g. `alias/gtcx-production-sovereign-gh-bog`).
- Note: the rotation **cadence** is being formalized here; annual automatic
  rotation on symmetric CMKs is a KMS setting to confirm per key (mark PLANNED
  where not yet enabled).

## Step-by-step procedure

1. List managed keys and aliases: `aws kms list-keys`, `aws kms list-aliases`.
2. For each key, check rotation state:
   `aws kms get-key-rotation-status --key-id <id>`.
3. For symmetric CMKs where automatic rotation is intended, enable it:
   `aws kms enable-key-rotation --key-id <id>` (record if it was already on).
4. For signing / per-sovereign keys where automatic rotation does not apply,
   perform manual rotation: create the new key version/key, update the alias to
   point at the new key, and retain the prior key for verification of
   previously signed artifacts (do not schedule deletion until re-verification).
5. Update Terraform state so `modules/kms-*` reflects the rotation; open a PR
   through the change process rather than drifting from IaC.
6. Confirm dependent services (RDS encryption, signing paths) resolve the new
   key without error; run a signing smoke check.
7. Record key id, alias, previous/new key reference, rotation type, operator,
   and timestamp.

## Evidence produced

Key-rotation record and the `get-key-rotation-status` output captured under
`audit/evidence/key-rotation-YYYY-MM-DD.json`. This record is **Type II
operating evidence** produced each time the SOP is run.

## Owner

fabric-os platform security (agent:security-engineer); sovereign-key rotation
requires Class S confirmation.
