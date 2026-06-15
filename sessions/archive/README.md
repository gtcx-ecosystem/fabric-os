# sessions/archive

**Session evidence cold storage** — not hand-offs.

| Contents                | Example                                                        |
| ----------------------- | -------------------------------------------------------------- |
| Transcript exports      | `2026-06-15/transcripts/fabric-6-15-kimi-fabric-6-15-kimi.txt` |
| Open-items snapshots    | `2026-06-15/ci/session-open-items-fabric-6-15-kimi.json`       |
| Transcript index copies | `2026-06-15/transcripts/fabric-6-15-kimi-index.json`           |

```bash
pnpm session:archive:write -- --session-id fabric-6-15-kimi
```

Hand-offs remain in [`../handoffs/`](../handoffs/).
