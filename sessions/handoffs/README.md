# sessions/handoffs

**Hand-off queue** — continuity docs for incoming agents (Protocol 49).

A hand-off is **not** an archive. It is an operational instruction set: story, open items, next actions, transcript excerpts.

| State      | Location                                                               | Meaning                                                           |
| ---------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Open       | `handoffs/*.md`                                                        | Not yet reconciled into workstream                                |
| Reconciled | Still `handoffs/*.md` + entry in `../ci/handoff-reconcile-latest.json` | Absorbed into P22 / backlog / coordination — file stays for audit |

**Never** move hand-offs to `archive/`. Use `session:archive:write` for transcript and CI evidence only.

```bash
pnpm session:handoff:write -- --transcript <path> --session-id <id>
pnpm session:handoff:reconcile:write -- --handoff <file.md>
```
