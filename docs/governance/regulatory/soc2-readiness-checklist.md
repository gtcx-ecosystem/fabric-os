---
title: 'SOC 2 Readiness Checklist'
status: current
date: 2026-06-07
owner: crypto-security-engineer
tier: critical
tags: ['protocol', 'documentation', 'governance']
review_cycle: on-change
document_type: protocol
---

# SOC 2 Readiness Checklist

## Agent ownership model

Control owners use `agent:<role>` unless escalated to CISO, Legal, or Board.

## Readiness package

This checklist no longer carries a standalone control skeleton. The
authoritative readiness artifacts are:

- **[control-matrix.md](./control-matrix.md)** — the spine: every applicable
  Trust Services Criterion mapped to its implementing control, evidence path,
  and honest design status (`designed` / `partial` / `gap`).
- **[gap-register.md](./gap-register.md)** — every `partial` / `gap` row plus the
  Type-II-only items, split into design-achievable-now vs requires-operating-time.
- **[system-description.md](./system-description.md)** — the SOC 2 §3 system
  description assembled from the real architecture.

**Status (2026-07-03).** This is a **design-adequacy (Type I)** posture, not an
assertion of operating effectiveness (Type II). The technical control substrate
(encryption in transit/at rest, logical access, detection, availability,
sovereignty/residency) is verified as `designed` against live AWS state and
committed Terraform. The residual work is (a) **10 design-achievable-now gaps**
— chiefly the human/procedural governance layer (control environment, board
oversight, risk assessment, change management, incident response, DR plan, data
classification) being authored in this package — and (b) **6 Type-II-deferred
items** that accrue evidence only over an observation period. See the gap
register for the itemized backlog and owners.
