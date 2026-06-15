# sessions

Operational continuity for agent sessions.

- `handoffs/` — **open** hand-off docs (until acknowledged + reconciled)
- `ci/` — session witnesses (hand-off, reconcile, archive, open-items)
- `transcripts/` — transcript index / pointer to transcript SoR
- `retrospectives/` — per-session retrospectives
- `archive/` — **reconciled** hand-offs only (moved from `handoffs/`)

## Hand-off lifecycle

```text
session:handoff:write  →  sessions/handoffs/*.md  (stays until reconciled)
session:handoff:reconcile  →  sessions/ci/handoff-reconcile-latest.json
session:archive:write  →  sessions/archive/<date>/  (reconciled only)
```

**Rule:** Any hand-off not yet acknowledged into the workstream stays in `handoffs/`.
