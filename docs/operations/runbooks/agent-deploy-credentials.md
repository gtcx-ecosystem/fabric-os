---
title: 'Agent deploy credentials — AWS + Terraform onboarding'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: operating
tags: [deploy, credentials, aws, terraform, agents, onboarding]
review_cycle: on-change
---

# Agent deploy credentials — AWS + Terraform

How an agent obtains and verifies AWS + Terraform credentials to deploy the GTCX
fleet without issues. Ownership (Protocol 19): **bridge-os** Baseline vault is
the credential system-of-record; **fabric-os** owns CI/automation secrets +
policy. Account **348389439381**, region **af-south-1**.

## 1. AWS credentials — the mechanism

Agents authenticate via the standard AWS credential chain. In precedence:

1. **Env vars** (preferred for CI / ephemeral):
   `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` (if STS),
   `AWS_DEFAULT_REGION=af-south-1`.
2. **Shared credentials file** `~/.aws/credentials` + `~/.aws/config` (region
   af-south-1) — how a provisioned dev workstation is set up.
3. **SSO / assume-role** (best practice): `aws sso login` or an IAM role via
   `AWS_PROFILE`, assuming a least-privilege deploy role — no long-lived keys.

**Where the keys come from:** the bridge-os vault, NOT hand-shared and NEVER in
git. Populate/verify locally:

```bash
pnpm --dir ../bridge-os agent:vault:verify            # confirm vault access
pnpm --dir ../bridge-os agent:vault:populate          # inject provider creds into the local env
```

Staging vs production keys are separated — see `bridge-os docs/operators/
vault-environments.md`. Never use a staging `.env` for production work.

**Verify before doing anything (mandatory first step):**

```bash
aws sts get-caller-identity        # must return account 348389439381
aws configure list                 # region should read af-south-1
```

If `get-caller-identity` fails → creds are not loaded; stop and fix (vault
populate / SSO login) — do not proceed blind.

## 2. Terraform — backend + flow

State + locks are remote per environment (do NOT run terraform without them):
| Env | State bucket (S3) | Lock table (DynamoDB) |
| --- | ----------------- | --------------------- |
| staging | `gtcx-terraform-state-staging` | `gtcx-terraform-locks-staging` |
| production | `gtcx-terraform-state-production` | `gtcx-terraform-locks-production` |

Region af-south-1. The backend is already declared in each
`fabric-os/deploy/terraform/environments/<env>/main.tf`.

```bash
cd fabric-os/deploy/terraform/environments/staging
terraform init                                   # connects to the S3 backend + lock table
terraform plan  -var-file=terraform.tfvars       # ALWAYS plan first — review the diff
terraform apply -var-file=terraform.tfvars        # apply only after reviewing plan
```

Terraform uses the same AWS credential chain as §1 — if `aws sts` works,
terraform authenticates.

## 3. Required IAM permissions (least-privilege deploy role)

The deploy identity needs: S3 (state bucket) + DynamoDB (lock table) read/write,
plus create/update on the resources it manages (RDS, EKS, VPC, KMS, ALB,
Route53, IAM for IRSA, CloudWatch). Prefer environment-scoped CodeBuild
executor roles over workstation keys. Confirm the identity's permissions before
a prod apply.

## 4. Deploy identity target posture

The steady-state deploy identities are `gtcx-staging-deploy-executor` and
`gtcx-production-deploy-executor`, with `gtcx-<env>-shared-deploy` reserved for
explicit shared-runner cases. The standalone `gtcx-deploy` role is retired as a
default target because it blurs environment boundaries. Root workstation
credentials are evidence of a bootstrap gap, not an acceptable steady-state
deploy path.

Required custody:

- Runtime owner: fabric-os owns the IAM roles, trust policies, permission
  boundaries, and CodeBuild executor policies.
- Credential SoR: bridge-os Baseline vault stores only scoped deploy material,
  never root keys.
- Local agents: retrieve via `pnpm --dir ../bridge-os agent:vault:populate`,
  then verify with `aws sts get-caller-identity`.
- Production: apply through the production CodeBuild deploy executor. If the
  executor itself must be bootstrapped, scope that bootstrap to the executor
  resources and write a separate witness.
- Deploy guard: `pnpm deployment:identity:check -- --json` must pass before
  live deploy execution. Account root fails; environment-scoped
  `gtcx-<env>-deploy-executor` and `gtcx-<env>-shared-deploy` roles pass by
  default. A temporary standalone role requires an explicit
  `DEPLOY_IDENTITY_ROLE_PATTERN` override and a bootstrap witness.

## 5. Production vault unlock posture

Production-tier material such as markets-os A3 secrets must not be reconstructed
from chat or copied from staging. Use one of these approved paths:

- Preferred: operator runs the bridge-os vault unlock ceremony locally and
  injects scoped production secrets into AWS Secrets Manager through fabric-os
  automation.
- CI path: CodeBuild executor receives only the named secret env refs needed for
  the run, using `--secret-env` style wiring.
- Not allowed: raw `BASELINE_MASTER_KEY` in shell history, docs, commits,
  process logs, or agent chat.

## 6. markets-os residual gates

markets-os handed off platform items from the 2026-07-03 demo/staging rollout.
fabric-os owns the infrastructure side; markets-os keeps app-layer deploys.

Immediate rules:

- App `DATABASE_URL` secrets must derive from RDS-managed master secrets or from
  one explicit rotation owner. Hand-written URLs are drift-prone and caused the
  stale staging password incident.
- For markets staging, `pg_cron` posture is a fabric-owned database decision:
  align `cron.database_name` to the application database before enabling
  partition maintenance in `gtxmarkets`.
- Terraform templates must be portable across non-US regions and smaller AZ
  lists. Template/provider FIPS and VPC subnet count bugs are not app-owner
  responsibilities.
- Run `pnpm terraform:lane:check -- --environment=<env>` before CodeBuild
  deploy plans. It performs required Terraform fmt/init/validate checks and
  runs `tflint`, `trivy`, and Infracost when those tools/API keys are available.
- The managed CodeBuild buildspec installs pinned `tflint`, `trivy`, and
  `infracost` binaries. Use `--include-infracost-secret` to inject
  `INFRACOST_API_KEY=gtcx/<env>/infracost-api-key` as a CodeBuild
  `SECRETS_MANAGER` override. Custom `--secret-env` refs must stay under
  `gtcx/*`.

## 7. Non-negotiable rules

- **No secrets in git** — vault or env only. Rotate any leaked key immediately.
- **Verify-first** — `aws sts get-caller-identity` before every deploy session.
- **Plan before apply** — never blind-apply; review the diff, especially prod.
- **Env separation** — staging creds never touch production; distinct state buckets.
- **Cost/teardown discipline** — tag ephemeral resources `gtcx:ttl-delete-after`
  and use the teardown guard (`cost-orphan-sweep.sh`); never orphan billable
  resources (see the DR-drill incident in `sop-backup-restore-test.md`).
- **Production is release-gated** — a green assurance run (qasc/ship/BETSI)
  before any prod cut; roll forward, never break-then-fix prod.

## 8. Pre-deploy checklist (paste to any agent)

```
[ ] aws sts get-caller-identity  -> account 348389439381
[ ] pnpm deployment:identity:check -- --json
[ ] aws configure list           -> region af-south-1
[ ] pnpm --dir ../bridge-os agent:vault:verify  (if using vault-sourced creds)
[ ] pnpm terraform:lane:check -- --environment=<env>
[ ] terraform init  (state bucket + lock table reachable)
[ ] terraform plan  reviewed
[ ] target env confirmed (staging vs production state bucket)
[ ] ephemeral resources carry gtcx:ttl-delete-after
```

Done = the agent can `terraform plan/apply` and run `aws`/`kubectl` against the
intended environment with verified identity, correct region, remote state, and
no secrets on disk.
