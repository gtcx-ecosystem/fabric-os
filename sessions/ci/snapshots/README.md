# sessions/ci/snapshots

Point-in-time **inventory snapshots** from each `session:open-items` run.

| Pattern                                           | Purpose                                         |
| ------------------------------------------------- | ----------------------------------------------- |
| `session-open-items-{sessionId}-{timestamp}.json` | Rolling synthesis history within a long session |

`pm/ci/session-open-items-latest.json` always holds the **latest** snapshot.  
This folder preserves history so long sessions are not reduced to one cumulative blur.

Hand-off (P49) links latest or a specific snapshot — it is not the same artifact.
