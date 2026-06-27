---
title: 'From fabric-os — Ledger OS durable host service hardening response'
status: closed
date: 2026-06-27
owner: fabric-os
to: ledger-os
from: fabric-os
tier: operating
document_type: coordination-ticket-response
tags: ['coordination', 'handoff', 'fabric-os', 'ledger-os', 'durable-host', 'p4']
review_cycle: on-change
storyId: STORY-G4-2
initiativeId: INIT-P4-INSTITUTIONAL
ticketId: TO-FABRIC-OS-LEDGER-DURABLE-HOST-SERVICE-2026-06-27
authorityClass: R
---

# From fabric-os — Ledger OS durable host service hardening response

**Ticket:** `TO-FABRIC-OS-LEDGER-DURABLE-HOST-SERVICE-2026-06-27`  
**Status:** closed  
**Authority class:** R  
**Closed at:** 2026-06-27T12:22:00Z

---

## Required response

| #   | Field                          | Value                                                                                                                                                                                                                    |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Service owner**              | fabric-os / ops (`amanianai@local-mac-staging`)                                                                                                                                                                          |
| 2   | **Host / environment**         | Local macOS staging host (`amanianai` user)                                                                                                                                                                              |
| 3   | **Ledger app service name**    | `com.gtcx.ledger-os-workbench`                                                                                                                                                                                           |
| 4   | **cloudflared service name**   | `com.gtcx.cloudflared-ledger-os-staging`                                                                                                                                                                                 |
| 5   | **Restart command**            | `launchctl unload /Users/amanianai/Library/LaunchAgents/com.gtcx.ledger-os-workbench.plist && launchctl load -w /Users/amanianai/Library/LaunchAgents/com.gtcx.ledger-os-workbench.plist` (same pattern for cloudflared) |
| 6   | **Logs path**                  | `/Users/amanianai/Library/Logs/gtcx/ledger-os/` (`workbench.log`, `workbench.error.log`, `cloudflared.log`, `cloudflared.error.log`)                                                                                     |
| 7   | **Validation command output**  | `PASS - witness: /Users/amanianai/Sites/gtcx-ecosystem/ledger-os/audit/evidence/route-audit-latest.json`                                                                                                                 |
| 8   | **Evidence path in fabric-os** | `audit/evidence/ledger-os-durable-host-service-2026-06-27.json`                                                                                                                                                          |

---

## What was installed

### 1. Ledger OS workbench launchd service

- **Plist:** `~/Library/LaunchAgents/com.gtcx.ledger-os-workbench.plist`
- **Wrapper script:** `/Users/amanianai/Sites/gtcx-ecosystem/ledger-os/deploy/staging/ledger-os-workbench-service.sh`
- **Behavior:**
  - Loads `deploy/staging/.env` for auth/M2M secrets.
  - Forces `LEDGER_OS_DEPLOYMENT_MODE=staging`, `LEDGER_OS_AUTH_MODE=gate`, `LEDGER_OS_TENANT_PROFILE=sis-inspections`.
  - Runs `pnpm start` → Next.js workbench on port `3400`.
  - `KeepAlive` true; survives host restart.

### 2. cloudflared connector launchd service

- **Plist:** `~/Library/LaunchAgents/com.gtcx.cloudflared-ledger-os-staging.plist`
- **Wrapper script:** `/Users/amanianai/Sites/gtcx-ecosystem/ledger-os/deploy/staging/cloudflared-ledger-os-staging-service.sh`
- **Config:** `/Users/amanianai/.cloudflared/config-ledger-os-staging.yml`
- **Tunnel:** `ledger-os-staging` (`83d32e7e-f3fa-4bba-8446-8152c083af58`)
- **Ingress:** `ledger.gtcx.trade` → `http://localhost:3400`
- **Behavior:** `KeepAlive` true; reconnects automatically.

---

## Verification

Validation command run after a full service unload/reload cycle:

```bash
cd /Users/amanianai/Sites/gtcx-ecosystem/ledger-os

LEDGER_OS_BASE_URL=https://ledger.gtcx.trade \
LEDGER_OS_TENANT_PROFILE=sis-inspections \
LEDGER_OS_ROUTE_AUDIT_HTTP=1 \
LEDGER_OS_ROUTE_AUDIT_WARM_MS=3000 \
pnpm routes:audit:http
```

**Result:** PASS — all static, navigation, HTTP, and warm-target checks passed.

Witness files:

- `/Users/amanianai/Sites/gtcx-ecosystem/ledger-os/audit/evidence/route-audit-latest.json`
- `/Users/amanianai/Sites/gtcx-ecosystem/fabric-os/audit/evidence/ledger-os-durable-host-service-2026-06-27.json`

---

## Notes for Ledger OS callback

- Durable services are active and restart-safe.
- `https://ledger.gtcx.trade/api/health` returns HTTP 200.
- You can now rerun the durable-host route audit and update:
  - `audit/evidence/ledger-corridor-witness-latest.json`
  - `docs/product/roadmap/8-5-institutional-readiness-uplift.md`
  - Mark the durable-host uplift gate service-hardening item closed.
