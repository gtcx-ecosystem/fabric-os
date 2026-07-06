---
title: 'Inbound ack - markets-os deployment infra ownership'
status: in_progress
date: 2026-07-03
from_repo: markets-os
to_repo: fabric-os
owner: fabric-os
priority: P1
document_type: inbound-ack
tier: operating
tags: [coordination, deployment, infrastructure, markets-os, terraform, secrets]
review_cycle: on-change
---

# Inbound ack - markets-os deployment infra ownership

fabric-os accepts the markets-os deployment infrastructure handoff.

## Source

- Handoff: `../markets-os/docs/operations/coordination/to-fabric-os-deploy-infra-ownership-2026-07-03.md`
- Handoff commit: `markets-os 5dcb66af`
- Backlog story: `P22-FAB-002`

## Ownership split

- markets-os keeps app-layer deployables, images, schema migrations, seeds, and
  launch-gate witnesses.
- fabric-os owns deploy identity, Terraform templates/modules, RDS parameter
  posture, production secret materialization, and infra static/cost checks.

## Actions landed in fabric-os

- `deploy/terraform/environments/template/main.tf`: FIPS endpoint use is now
  region-aware instead of always true.
- `deploy/terraform/environments/template/main.tf`: new `db_engine_version`
  variable passes the selected PG version into the database module.
- `deploy/terraform/modules/database/main.tf`: default PostgreSQL engine version
  moved from retired `16.6` to `16.14`.
- `deploy/terraform/modules/vpc/main.tf`: public/private/database subnet CIDRs
  now follow the supplied availability-zone count instead of assuming exactly
  three AZs.
- `docs/operations/runbooks/agent-deploy-credentials.md`: captured the
  environment-scoped CodeBuild deploy identity posture, production vault unlock
  posture, markets-os `DATABASE_URL` hygiene, and `pg_cron` ownership rule.
- `platform/scripts/terraform-static-cost-check.mjs`: added a Terraform lane
  witness that runs required fmt/init/validate and optional `tflint`, `trivy`,
  and Infracost checks when the tools are present.
- `platform/scripts/codebuild-deploy-runner.mjs`: wired the Terraform static/cost
  lane into CodeBuild plan/apply execution before Terraform plan.
- `platform/scripts/deploy-identity-check.mjs`: added a deploy identity guard
  that rejects account root and accepts environment-scoped
  `gtcx-<env>-deploy-executor` or `gtcx-<env>-shared-deploy` roles by default.
- `platform/scripts/codebuild-deploy-runner.mjs`: runs the deploy identity guard
  first so root credentials cannot silently execute the managed deploy lane.
- `deploy/terraform/modules/database/main.tf`: made `cron.database_name`
  explicitly configurable while preserving the operational DB default.
- `deploy/terraform/environments/staging/main.tf`: set staging `pg_cron` target
  to `gtxmarkets` for markets-os partition maintenance and updated the stale
  staging PG16 default to `16.14`.
- `deploy/codebuild/deploy-buildspec.yml`: installs pinned `tflint`, `trivy`,
  and `infracost` binaries so the Terraform static/cost lane runs scanner checks
  in the managed CodeBuild path.
- `platform/scripts/codebuild-deploy-start.mjs`: adds
  `--include-infracost-secret`, expanding to the canonical
  `gtcx/<env>/infracost-api-key` Secrets Manager ref, and rejects non-`gtcx/*`
  secret refs.
- `audit/evidence/deploy-custody-live-probe-latest.json`: records read-only AWS
  custody state. Current local identity is account root; `gtcx-deploy` is
  absent; staging CodeBuild deploy executor exists; production CodeBuild deploy
  executor is absent; staging/production Infracost secret refs are absent.

## Still open

- Provision the missing environment-scoped production CodeBuild executor role;
  the standalone `gtcx-deploy` role is formally retired from the default
  steady-state allowlist.
- Provision `gtcx-production-deploy-executor` through the approved production
  deploy plan before production apply.
- Materialize A3 production secrets through bridge-os vault ceremony or scoped
  CodeBuild secret refs.
- Materialize `gtcx/<env>/infracost-api-key` in AWS Secrets Manager so the
  existing CodeBuild `--include-infracost-secret` path can run Infracost instead
  of recording an explicit credential skip.

## markets-os ingress posture (2026-07-06)

**Decision:** `markets-os` remains an **internal deployed service** with
**evidence-only** public URL status until an explicit DNS + ACM + ingress cutover
(Class A). Do not block pilot engineering on a public hostname.

| Surface        | Posture                                                               |
| -------------- | --------------------------------------------------------------------- |
| K8s deployment | `gtcx-staging/markets-os` — deployed                                  |
| Ingress host   | `markets-staging.gtcx.markets` — configured in cluster                |
| Public URL     | **Not promoted** — DNS writes blocked (Cloudflare token 403 for zone) |
| Pilot evidence | `pnpm markets:staging:verify:write` + deployment status report        |

Near-term cutover domain: `gtcx.markets` (ACM issued). Brand `.africa` apex domains
require separate DNS + ACM + app binding before promotion to current links.

## Definition of done

- markets-os A3 production cut can run through fabric-os managed deploy identity.
- No root credentials are needed for steady-state deploys.
- Managed deploy execution fails fast if account root is the active caller.
- markets-staging `pg_cron` targets `gtxmarkets` by Terraform variable, with a
  module test covering the override.
- CodeBuild installs `tflint`, `trivy`, and `infracost`, and archives the
  Terraform static/cost witness.
- CodeBuild start wrapper injects only `gtcx/*` Secrets Manager refs, including
  the canonical Infracost key when requested.
- App database URLs derive from RDS-managed truth or one rotation owner.
- Terraform template/module checks catch region, engine-version, and subnet-count
  regressions before environment rollout.
