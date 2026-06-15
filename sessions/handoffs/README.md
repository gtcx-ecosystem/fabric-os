# sessions/handoffs

**Active hand-off queue** — Protocol 49.

Hand-offs remain here until they are:

1. **Acknowledged and reconciled** into the current workstream (`pnpm session:handoff:reconcile -- --handoff <file> --write`)
2. **Archived** after reconciliation (`pnpm session:archive:write`)

Unacknowledged hand-offs are **never** auto-moved to `archive/` when a newer hand-off is written.

See [../README.md](../README.md).
