---
title: 'Data platform and external deploy readiness'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: critical
authority: ADR-002
version: 1.0.0
review_cycle: on-change
tags: [fabric-os, deployment, data-platform, demo]
---

# Data Platform And External Deploy Readiness

This runbook turns ADR-002 into a demo/staging/production operator path for
fabric-os. It prepares migrations, seed data, container/build surfaces, and
commands up to the credential/network line. Do not claim deployed until the AWS,
Docker, Kubernetes, migration, seed, and health commands have actually exited
successfully in the target environment.

External hosting target: `fabric.gtcx.africa`.

## Data-Dimension Inventory

| Dimension              | Verified fabric-os surface                                                                                             | Evidence                                                                                                                                                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| System of record       | RDS PostgreSQL 16 is the fleet SoR; fabric-os owns the Terraform database module and env scaffolds.                    | `docs/architecture/decisions/ADR-002-data-platform-postgres-pgvector-timeseries.md`, `deploy/terraform/environments/demo/main.tf`, `deploy/terraform/environments/staging/main.tf`, `deploy/terraform/environments/production/main.tf` |
| Migration runner       | `DATABASE_URL` driven SQL migration runner.                                                                            | `deploy/03-platform/scripts/migrate.sh`                                                                                                                                                                                                |
| Seed runner            | Non-production SQL seed runner; refuses `production` and `prod`.                                                       | `deploy/03-platform/scripts/seed.sh`                                                                                                                                                                                                   |
| Vector                 | ADR-002 requires `pgvector`; this repo has no verified fabric-owned code path consuming a vector column.               | `deploy/migrations/audit/002_data_platform_extensions_and_replay_timeseries.sql`                                                                                                                                                       |
| Time series            | Audit/replay rows are append-heavy timestamped event streams.                                                          | `deploy/migrations/audit/001_create_audit_events.sql`, `deploy/docker/docker/init-scripts/postgres-audit/01-schema.sql`                                                                                                                |
| Runtime service stores | Replay guard requires Redis in production; compliance gateway can use NDJSON audit-query store and signs audit events. | `platform/tools/replay-protection/src/server.mjs`, `platform/tools/compliance-gateway/src/server.mjs`                                                                                                                                  |
| External deploy path   | CodeBuild in VPC plus Terraform/Argo CD/EKS ownership for `fabric.gtcx.africa`.                                        | `deploy/codebuild/README.md`, `platform/scripts/codebuild-deploy-start.mjs`, `platform/scripts/codebuild-deploy-runner.mjs`                                                                                                            |

## ADR-002 Alignment

Run this check before any external demo:

```bash
pnpm data-platform:check
```

The migration at
`deploy/migrations/audit/002_data_platform_extensions_and_replay_timeseries.sql`
does three things:

1. Enables `vector`, `pg_partman`, and `pg_cron` with guarded `NOTICE` fallback
   when a local/dev database lacks extension binaries.
2. Adds BRIN indexes to verified append-heavy timestamp columns:
   `gtcx_audit.replay_events.created_at`, `gtcx_audit.replay_events.timestamp_ms`,
   `public.audit_records.created_at`, and `public.audit_records.timestamp`.
3. Avoids speculative vector columns because no fabric-owned consumer reads one.

## Demo Environment Path

Credential/network boundary: the following commands require AWS credentials,
network access, Docker where images are built, and a target VPC/EKS/RDS context.
Prepare them in review; execute only with the appropriate environment authority.

```bash
cd deploy/terraform/environments/demo
terraform init
terraform plan -var-file=terraform.tfvars
terraform apply -var-file=terraform.tfvars
```

After infrastructure exists:

```bash
export DATABASE_URL='postgres://...demo...'
bash deploy/03-platform/scripts/migrate.sh development
bash deploy/03-platform/scripts/seed.sh demo
pnpm demo:check
pnpm data-platform:check
pnpm qasc:repo -- --repo fabric-os --json
```

The external demo endpoint target is `https://fabric.gtcx.africa`; DNS/TLS and
ingress health are deploy-time checks, not package-readiness claims.

Use `development` for the migration gate until a dedicated `demo` gate is added;
the database target is still controlled by `DATABASE_URL`. Never run the seed
script against production.

## Staging Path

```bash
cd deploy/terraform/environments/staging
terraform init
terraform plan -var-file=terraform.tfvars
terraform apply -var-file=terraform.tfvars

export DATABASE_URL='postgres://...staging...'
export AUDIT_DATABASE_URL='postgres://...staging-audit-admin...'
export AUDIT_WRITER_DATABASE_URL='postgres://...staging-audit-writer...'
bash deploy/03-platform/scripts/migrate.sh staging --force
pnpm daas:fleet:health
```

Staging is not healthy until `pnpm daas:fleet:health` exits 0. The current
ship-readiness report records required service 503s, so a staging demo must
either use offline-contract mode or first remediate those services.
The public staging/demo host target remains `https://fabric.gtcx.africa` unless
an environment-specific subdomain is introduced in Terraform and DNS.

## Production Path

Production execution is Class A/S governed. Use CodeBuild in the VPC and Argo
CD/EKS where the deployment contract applies. Do not execute production from
GitHub Actions while billing is locked.

```bash
pnpm deployment:codebuild:start -- \
  --environment production \
  --mode terraform-plan \
  --source-version <reviewed-commit>
```

Production migration requires explicit approval and live credentials:

```bash
export DATABASE_URL='postgres://...production...'
export AUDIT_DATABASE_URL='postgres://...production-audit-admin...'
export AUDIT_WRITER_DATABASE_URL='postgres://...production-audit-writer...'
bash deploy/03-platform/scripts/migrate.sh production --force
```

No production seed command is allowed.

## Build/Container Surfaces

| Surface                      | Build or run command                                                                             | Source                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Compliance gateway           | `pnpm --filter @gtcx/compliance-gateway test`                                                    | `platform/tools/compliance-gateway/package.json`     |
| Compliance MCP               | `pnpm --filter @gtcx/compliance-gateway-mcp test`                                                | `platform/tools/compliance-gateway-mcp/package.json` |
| Replay guard                 | `pnpm --filter @gtcx/replay-protection test`                                                     | `platform/tools/replay-protection/package.json`      |
| USSD handler                 | `pnpm --filter @gtcx/ussd-handler test`                                                          | `platform/tools/ussd-handler/package.json`           |
| Audit flush sidecar          | `docker build -f platform/tools/audit-flush/Dockerfile platform/tools/audit-flush`               | `platform/tools/audit-flush/Dockerfile`              |
| Compliance gateway container | `docker build -f platform/tools/compliance-gateway/Dockerfile platform/tools/compliance-gateway` | `platform/tools/compliance-gateway/Dockerfile`       |
| Replay guard container       | `docker build -f platform/tools/replay-protection/Dockerfile platform/tools/replay-protection`   | `platform/tools/replay-protection/Dockerfile`        |

Docker builds require Docker daemon access and may require network access for
base images. If unavailable, report as blocked; do not fabricate container proof.
