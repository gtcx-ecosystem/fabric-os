# sessions

Operational continuity for agent sessions.

| Folder            | Purpose                                                                                |
| ----------------- | -------------------------------------------------------------------------------------- |
| `handoffs/`       | **Hand-offs** — continuity queue for the next agent (stays here; not archived)         |
| `ledger/`         | **Live session ledger** — gems, CI insights, ideas (P51 — created at `baseline start`) |
| `transcripts/`    | Live transcript index + local copies                                                   |
| `archive/`        | **Cold evidence** — archived transcripts, open-items snapshots, forensic CI            |
| `ci/`             | Machine witnesses (hand-off, reconcile, archive, open-items)                           |
| `retrospectives/` | Session retrospectives                                                                 |

## Hand-off vs archive (different concerns)

```text
Hand-off (continuity)                Archive (evidence)
─────────────────────                ──────────────────
session:handoff:write                session:archive:write
  → sessions/handoffs/*.md             → sessions/archive/<date>/transcripts/
  → stays until reconciled             → sessions/archive/<date>/ci/
session:handoff:reconcile              (never moves handoffs/)
  → ci/handoff-reconcile-latest.json
  → marks work absorbed into workstream
```

**Hand-off** answers: _what must the next agent do?_  
**Archive** answers: _what raw session evidence do we retain for audit/replay?_

See Protocol 51 · `baseline-os/pm/spec/session-forensic-synthesis.json` · Protocol 49 for hand-off.
