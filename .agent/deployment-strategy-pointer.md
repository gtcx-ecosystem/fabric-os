## Infrastructure & Deployment Strategy (always-loaded)

**This is not tribal knowledge. The strategy is spec'd, provisioned, and enforced — never re-derive it.**

**SoR (machine-readable, authoritative):**

- `machine/spec/deployment-ops-contract.json` (`v1.0.0`) — the CI/CD execution doctrine.
- `machine/spec/deployment-fleet-matrix.json` — the fabric-provisions-vs-repos-own split, per-repo roles + manifests.
- Prose entry: `docs/operations/deployment/README.md`. Live cluster plan: `docs/operations/runbooks/ecosystem-deployment-plan.md`.

**Ownership split (fleet matrix):** Fabric OS owns fleet deployment **execution, evidence, and runtime Kubernetes manifests** (`deploy/kubernetes/overlays/{staging,production}/<repo>/`). Owner repos own **source code, image/package production, and app-specific smoke/readiness**. Each repo's role (`fabric-control-plane` · `runtime-service` · `static-artifact` · `runtime-consumer` · `profile-managed-runtime` · `governance-no-runtime`) is assigned in the fleet matrix and pinned locally in `<repo>/operations/deployment-profile.json` + `operations/fabric-contract.json`.

**CI/CD execution model:**

- **Source control:** GitHub, source-control only. Production CI/deploy execution must **not** depend on GitHub Actions (billing-independent posture).
- **CI executor:** AWS CodeBuild **in-VPC** — `deploy/terraform/modules/codebuild-deploy-executor`.
- **CD:** Argo CD **in EKS** — `deploy/terraform/modules/argocd`; immutable image digests; manual initial sync; rollback to prior git commit / prior image digest.
- **Runtime cloud:** AWS **`af-south-1`**. GCP only for GTCX Intelligence / Bridge Phase 3 ML artifact bridge.
- **Production EKS API public access is forbidden as a CI workaround** — use the in-VPC executor or an in-cluster controller.

**FinOps caps:** `$1500`/mo fleet · `$1200` production · `$400` nonprod.

**Authority (P28):** `terraform-apply` · `argocd-production-sync` · `production-kubernetes-apply` are **Class A** (require artifact). Billing-account / legal / cloud-placement-expansion decisions are **Class S**.

**Enforcement:** `pnpm deployment:ops:contract:check` (contract + docs coherence) and `pnpm deployment:surface-sync:check` (this section stays synced to the SoR version + per-repo profile is present and role-correct). Both fail CI on drift.
