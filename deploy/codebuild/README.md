# CodeBuild Deploy Executor

This folder contains the AWS-owned deployment execution path for Fabric OS.
GitHub is used as SCM input only; GitHub Actions is not the production deploy
executor while the billing lock is unresolved.

## Files

| File                   | Purpose                                                                      |
| ---------------------- | ---------------------------------------------------------------------------- |
| `deploy-buildspec.yml` | CodeBuild buildspec used by staging and production deploy executor projects. |
| `image-buildspec.yml`  | CodeBuild buildspec used for AWS-native image publication to ECR.            |

## Local Commands

```bash
pnpm deployment:ops:test
pnpm deployment:identity:check -- --json
pnpm terraform:lane:check -- --environment=staging --json
pnpm deployment:codebuild:runner -- --environment=staging --mode=plan --write
pnpm deployment:codebuild:start -- --environment=staging --mode=plan --write
pnpm deployment:codebuild:image:start -- --source-dir=../compliance-os --dockerfile=platform/services/vxa-api/Dockerfile --repository=gtcx-compliance-os-vxa-api --tag=staging-remediate-20260704 --write
```

## Live Execution

Live AWS execution requires the Terraform-provisioned CodeBuild project:

- `gtcx-staging-deploy-executor`
- `gtcx-production-deploy-executor`

The buildspec pins Node.js 22 because the workspace includes packages with a
Node.js `>=22.12.0` engine requirement. It also activates the exact pnpm version
declared by the root `packageManager` field.

The buildspec also installs the Terraform lane scanners before the deploy
runner:

- `tflint` `0.55.1`
- `trivy` `0.58.2`
- `infracost` `0.10.41`

Use `--execute` only in a credentialed session. `terraform-apply`, and
production `argocd-sync`, require `--class-a-ref=<artifact>`.

The runner executes `deployment:identity:check` first. Account root is rejected;
accepted callers are environment-scoped `gtcx-<env>-deploy-executor` or
`gtcx-<env>-shared-deploy` roles unless `DEPLOY_IDENTITY_ROLE_PATTERN` is
overridden by a reviewed deploy artifact. The standalone `gtcx-deploy` role is
retired from the default steady-state allowlist.

### Secret environment variables

Use `--secret-env=NAME=SECRETS_MANAGER_REFERENCE` for deployment credentials.
Do not pass tokens through `--env`, because `--env` is a plaintext CodeBuild
override and is recorded in start evidence.

For Cloudflare DNS-backed ACM validation, mirror the Baseline Vault
`CLOUDFLARE_DNS_API_TOKEN` value into an AWS Secrets Manager secret that matches
the deploy executor IAM boundary (`gtcx/*`), then start a staging plan with:

```bash
pnpm deployment:codebuild:start -- --environment=staging --mode=plan --secret-env=CLOUDFLARE_API_TOKEN=gtcx/staging/cloudflare-dns-api-token --write
```

For Infracost execution, pass the API key as a Secrets Manager override. Without
that secret, the Terraform lane still runs Terraform, `tflint`, and `trivy`, and
records Infracost as an explicit skip.

```bash
pnpm deployment:codebuild:start -- --environment=staging --mode=plan --include-infracost-secret --write
```

The wrapper expands `--include-infracost-secret` to
`INFRACOST_API_KEY=gtcx/<env>/infracost-api-key` as a CodeBuild
`SECRETS_MANAGER` override. Custom `--secret-env` references are accepted only
under the `gtcx/*` Secrets Manager namespace.

## Evidence

The runner writes redacted evidence to:

- `audit/evidence/codebuild-deploy-runner-latest.json`
- `audit/evidence/codebuild-deploy-start-latest.json`
- `audit/evidence/deploy-identity-check-latest.json`
- `audit/evidence/terraform-static-cost-check-latest.json`

WORM evidence writes require the CodeBuild role permissions declared in
`deploy/terraform/modules/codebuild-deploy-executor/`.

## AWS-native image publication

Use `deployment:codebuild:image:start` when GitHub Actions or GHCR are not the
delivery path. The wrapper packages the owner checkout as an S3 source ZIP,
starts the deploy executor with Docker privileged mode, and uses
`image-buildspec.yml` to build and push an AMD64 image to ECR.

Current deploy executor IAM allows image publication to `gtcx-*` ECR
repositories. Use role-compatible repository names such as:

- `gtcx-compliance-os-via-api`
- `gtcx-compliance-os-vxa-api`

Example:

```bash
pnpm deployment:codebuild:image:start -- \
  --source-dir=../compliance-os \
  --dockerfile=platform/services/vxa-api/Dockerfile \
  --repository=gtcx-compliance-os-vxa-api \
  --tag=staging-remediate-20260704 \
  --execute \
  --write
```

The source checkout must be clean for `--execute` unless `--allow-dirty` is
explicitly passed. This keeps live ECR images reproducible from owner-repo
source.
