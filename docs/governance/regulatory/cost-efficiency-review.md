---
title: 'Cloud cost + operational efficiency review'
status: current
date: 2026-07-03
owner: fabric-os
document_type: finops-review
tier: operating
tags: [fabric-os, finops, cost, operations, betsi-enterprise]
review_cycle: monthly
---

# Cloud cost + operational efficiency review

First-party review of AWS account 348389439381 (af-south-1). All figures pulled
live from Cost Explorer 2026-07-03 or marked UNKNOWN. Read-only; nothing billable
was changed. Feeds the BETSI **Enterprise** domain (E3 data handling + SLAs).

## Spend (verified, Cost Explorer)

| Month             | Total                  |
| ----------------- | ---------------------- |
| April 2026        | $0                     |
| May 2026          | $2,151                 |
| June 2026         | $3,790                 |
| July MTD (3 days) | $242 (~$2.5k run-rate) |

### June top cost drivers

| Service                   | $     | Share |
| ------------------------- | ----- | ----- |
| EKS (3 clusters)          | 1,296 | 34%   |
| RDS (7 instances)         | 660   | 17%   |
| VPC (NAT gateways ×envs)  | 438   | 12%   |
| EC2 compute               | 258   | 7%    |
| Tax                       | 235   | 6%    |
| EC2-other (EBS/snapshots) | 208   | 5%    |
| ELB                       | 182   | 5%    |
| CloudWatch                | 131   | 3%    |

## Efficiency-control posture (DEFINED / APPLIED / VERIFIED)

| Control                                | Status                  | Evidence                                                  |
| -------------------------------------- | ----------------------- | --------------------------------------------------------- |
| AWS Budgets                            | **APPLIED** (2 budgets) | `aws budgets describe-budgets` = 2                        |
| Cost-anomaly monitor                   | **APPLIED** (1)         | `aws ce get-anomaly-monitors` = 1                         |
| cost-profile terraform                 | DEFINED                 | `modules/cost-profile`                                    |
| Mandatory tagging + enforcement        | **GAP**                 | no tag policy / Config rule verified                      |
| Non-prod off-hours scheduling          | **GAP**                 | staging/testnet run 24×7                                  |
| Commitment coverage (Savings Plans/RI) | UNKNOWN                 | assume all on-demand                                      |
| Ephemeral-resource TTL guard           | **GAP → FIXED**         | `platform/scripts/ops/cost-orphan-sweep.sh` (this change) |

## Waste register (verified live)

| Resource            | Detail                          | Est. $/mo | Safe to remove?     |
| ------------------- | ------------------------------- | --------- | ------------------- |
| 4× unattached EBS   | 45 GB total, idle since 2026-05 | ~$5       | yes (confirm)       |
| 1× unassociated EIP | eipalloc-038e8b2276f6ec2a2      | ~$3.6     | yes (confirm)       |
| DR-drill instance   | orphaned 2026-07-03             | —         | **already deleted** |

## Savings roadmap (biggest win first)

1. **Non-prod scheduling** — stop staging + testnet-pilot RDS/EKS off-hours
   (~65% idle) → est. UNKNOWN but likely the largest lever (EKS+RDS non-prod ≈
   $700–900/mo of the total). Needs a scheduler (EventBridge/Lambda or karpenter
   scale-to-zero). — **highest leverage**
2. **NAT gateway consolidation** — $438/mo across per-env NATs; evaluate shared
   egress or NAT instances for non-prod.
3. **Reclaim waste now** — delete the 4 EBS + 1 EIP (~$9/mo, confirm-gated).
4. **Commitment coverage** — if steady-state, Savings Plans on the prod baseline.
5. **CloudWatch log retention** — $131/mo; verify retention policies aren't ∞.

## Ephemeral-resource guard (the DR-drill fix)

`cost-orphan-sweep.sh` reports (and with `--delete` + confirmation removes)
unattached EBS, unassociated EIPs, and any resource past its
`gtcx:ttl-delete-after` tag. Ephemeral/drill resources MUST be tagged with that
TTL at creation; the sweep (run by cron/EventBridge) tears them down
**independently of the caller** — closing the incident where an inline teardown
trap failed to fire on interruption. Wired into `sops/sop-backup-restore-test.md`.
