# sessions/ledger

**Live session ledger** (Protocol 51) — created at `baseline start`, appended during work.

**Agent reference:** [`../TRACKED-ITEMS.md`](../TRACKED-ITEMS.md)

```bash
# Auto at baseline start (compliance gate — blocks session if fail)
baseline start

pnpm session:compliance:check
pnpm session:record -- --list
pnpm session:record -- --category gems --type gem --summary "Archive ≠ hand-off"
pnpm session:record -- --category flags --type flag.ci --summary "validate-all 49/55" --refs SECAS-S2-01

# Closure synthesis
pnpm session:open-items
```

| File                               | Purpose                                 |
| ---------------------------------- | --------------------------------------- |
| `{sessionId}.json`                 | Event log: gems, bugs, probes, P22 head |
| `../ci/session-ledger-active.json` | Pointer to active ledger                |

Synthesis at closure merges ledger + transcript + git → `pm/ci/session-open-items-latest.json`.
