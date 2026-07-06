---
title: 'QASC/DSLC/SHIP fleet parity'
status: current
date: 2026-07-06
owner: fabric-os
authority: GTCX-QASC-001 + GTCX-DSLC-001 + GTCX-SHIP-001
version: 1.0.0
---

# QASC/DSLC/SHIP Fleet Parity

Command health: **pass**.
Strict pass: **no** (3/7 repos at parity).

| Classification  | Count |
| --------------- | ----: |
| local-complete  |     0 |
| fabric-provider |     1 |
| delegated       |     2 |
| exempt          |     0 |
| gap             |     4 |

| Repo       | Classification  | Valid | Next remediation                                                                                                                                                                  |
| ---------- | --------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| fabric-os  | fabric-provider | yes   | Maintain Fabric-owned AaaS/QASC/DSLC/SHIP provider contracts and release commands.                                                                                                |
| canon-os   | gap             | no    | Either add repo-local qasc:check/dslc:check/ship:check with specs and latest witnesses, or add an explicit Fabric delegation pin plus current delegated QASC/DSLC/SHIP witnesses. |
| bridge-os  | gap             | no    | Either add repo-local qasc:check/dslc:check/ship:check with specs and latest witnesses, or add an explicit Fabric delegation pin plus current delegated QASC/DSLC/SHIP witnesses. |
| agile-os   | gap             | no    | Either add repo-local qasc:check/dslc:check/ship:check with specs and latest witnesses, or add an explicit Fabric delegation pin plus current delegated QASC/DSLC/SHIP witnesses. |
| venture-os | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| nyota-ai   | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| solar-ai   | gap             | no    | Restore checkout/package.json or remove repo from the versioned Fabric parity denominator.                                                                                        |

Machine witness: `audit/evidence/qasc-dslc-ship-fleet-parity-latest.json`.
