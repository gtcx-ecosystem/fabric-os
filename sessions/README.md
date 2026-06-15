# sessions

Operational continuity for agent sessions.

| Folder             | Purpose                                                                            |
| ------------------ | ---------------------------------------------------------------------------------- |
| `handoffs/`        | **Hand-offs** — continuity queue for the next agent (stays here; not archived)     |
| `TRACKED-ITEMS.md` | **Agent taxonomy** — bugs, violations, flags, features, intake, … (what to record) |
| `ledger/`          | **Live session ledger** — structured events per TRACKED-ITEMS (P51)                |
| `transcripts/`     | Live transcript index + local copies                                               |
| `archive/`         | **Cold evidence** — archived transcripts, open-items snapshots, forensic CI        |
| `ci/`              | Machine witnesses (hand-off, reconcile, archive, open-items)                       |
| `retrospectives/`  | Session retrospectives                                                             |

## Hand-off vs archive vs inventory (different concerns)

```text
Hand-off (P49 continuity)           Inventory (P51 synthesis)        Archive (evidence)
─────────────────────────           ─────────────────────────        ──────────────────
session:handoff:write               session:open-items               session:archive:write
  → sessions/handoffs/*.md            → pm/ci/session-open-items-latest.json
  → discrete interrupt only             → rolling snapshot (milestones)
  → next agent actions                  → sessions/ci/snapshots/*.json
session:handoff:reconcile             (NOT hand-off boundary)
```

**Hand-off** answers: _what must the next agent do at this interrupt?_  
**Open-items** answers: _what is open / learned / deferred right now?_ (cumulative in long sessions)  
**Archive** answers: _what raw session evidence do we retain?_

See Protocol 51 · `pm/spec/session-tracked-items.json` · `sessions/TRACKED-ITEMS.md`

## Commands (fabric-os)

```bash
pnpm agent:start              # baseline start + session:post-start
pnpm session:post-start       # ledger bootstrap + protocol/ci capture
pnpm session:tracked-items    # taxonomy reference
pnpm session:record -- --category gems --type gem --summary "..."
pnpm session:open-items       # inventory snapshot + git auto-catalog
pnpm session:handoff:write    # P49 interrupt continuity
```
