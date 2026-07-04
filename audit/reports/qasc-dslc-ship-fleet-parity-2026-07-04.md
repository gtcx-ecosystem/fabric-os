---
title: 'QASC/DSLC/SHIP fleet parity'
status: current
date: 2026-07-04
owner: fabric-os
authority: GTCX-QASC-001 + GTCX-DSLC-001 + GTCX-SHIP-001
version: 1.0.0
---

# QASC/DSLC/SHIP Fleet Parity

Command health: **pass**.
Strict pass: **no** (17/21 repos at parity).

| Classification  | Count |
| --------------- | ----: |
| local-complete  |     1 |
| fabric-provider |     1 |
| delegated       |    15 |
| exempt          |     0 |
| gap             |     4 |

| Repo           | Classification  | Valid | Next remediation                                                                                                                                                                  |
| -------------- | --------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| agile-os       | gap             | no    | Either add repo-local qasc:check/dslc:check/ship:check with specs and latest witnesses, or add an explicit Fabric delegation pin plus current delegated QASC/DSLC/SHIP witnesses. |
| baseline-os    | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| bridge-os      | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| canon-os       | gap             | no    | Either add repo-local qasc:check/dslc:check/ship:check with specs and latest witnesses, or add an explicit Fabric delegation pin plus current delegated QASC/DSLC/SHIP witnesses. |
| compliance-os  | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| document-os    | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| ecosystem-os   | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| exploration-os | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| fabric-os      | fabric-provider | yes   | Maintain Fabric-owned AaaS/QASC/DSLC/SHIP provider contracts and release commands.                                                                                                |
| griot-ai       | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| gtcx-os        | local-complete  | yes   | Maintain repo-local QASC/DSLC/SHIP scripts, specs, and latest witnesses.                                                                                                          |
| inspection-os  | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| ledger-os      | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| ledger-ui      | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| markets-os     | gap             | no    | Either add repo-local qasc:check/dslc:check/ship:check with specs and latest witnesses, or add an explicit Fabric delegation pin plus current delegated QASC/DSLC/SHIP witnesses. |
| nyota-ai       | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| sensei-os      | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| terminal-os    | gap             | no    | Either add repo-local qasc:check/dslc:check/ship:check with specs and latest witnesses, or add an explicit Fabric delegation pin plus current delegated QASC/DSLC/SHIP witnesses. |
| terra-os       | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| venture-os     | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |
| veritas-ai     | delegated       | yes   | Maintain pinned Fabric delegation and current QASC/DSLC/SHIP delegated witnesses.                                                                                                 |

Machine witness: `audit/evidence/qasc-dslc-ship-fleet-parity-latest.json`.
