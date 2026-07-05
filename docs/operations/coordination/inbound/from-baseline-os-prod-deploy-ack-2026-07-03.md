---
title: 'Inbound ack - baseline-os production AWS deploy handoff'
status: in_progress
date: 2026-07-03
from_repo: baseline-os
to_repo: fabric-os
owner: fabric-os
priority: P0
document_type: inbound-ack
tier: operating
tags: [coordination, deployment, production, terraform, protocol-19, protocol-24]
review_cycle: on-change
---

# Inbound ack - baseline-os production AWS deploy handoff

fabric-os accepts ownership of the baseline-os production AWS deploy handoff.

## Source

- Handoff: `../baseline-os/workstream/coordination/HANDOFF-FABRIC-OS-PROD-DEPLOY-2026-07-03.md`
- Hub item: `fabric-os-1783087865427`
- Backlog story: `P22-FAB-001`
- Plan witness: `audit/evidence/terraform-plan-production-latest.json`

## fabric-os ack

fabric-os is the correct owner for production deploy custody because the production plan includes
`module.codebuild_deploy_executor`, and Protocol 19 puts CI/automation deploy secrets and managed
deploy identity under fabric-os. Production must not be applied from an unconstrained root
workstation session except for a deliberately scoped bootstrap if required to create the executor.

## Re-plan result

On 2026-07-03, fabric-os refreshed the production Terraform plan from
`deploy/terraform/environments/production` with Terraform 1.9.8 and the Cloudflare DNS token loaded
from AWS Secrets Manager into the process environment.

Result:

- `71` to add
- `17` to change
- `0` to destroy
- `0` replacements

The plan matches the baseline-os review and remains non-destructive. No production apply was run.

## Apply gate

Production apply remains Class A. The next action is to run the apply through the managed
deploy-lane identity, preferably the scoped CodeBuild deploy executor. If the executor must be
created first, constrain any bootstrap to the executor path and record that bootstrap separately.

## Follow-up retained

- Write `terraform-apply-production-*.json` only after an actual production apply.
- Record the non-prod nights/weekends scheduler follow-up for staging/testnet cost reduction.
- Keep the root identity finding visible until the environment-scoped executor path is active.
