---
title: 'Inbound — ecosystem deployment reconciliation (from gtcx-os deploy program)'
status: open
date: 2026-07-03
from_repo: gtcx-os
to_repo: fabric-os
owner: fabric-os (platform/infra)
priority: P1
document_type: inbound-ticket
tier: operating
tags: [coordination, deployment, staging, argocd, ghcr, capacity]
review_cycle: on-change
---

# Inbound: ecosystem deployment reconciliation

**From:** gtcx-os deploy-and-seal program · **To:** fabric-os (owns AWS/K8s/
ArgoCD/CodeBuild deploy lane) · **Priority:** P1 (major deployment planned)

## Context

Live-probed staging reconciliation of the gtcx-ecosystem ahead of a major
deployment. Full plan + evidence (single source of truth — link, don't copy):
`fabric-os/docs/operations/runbooks/ecosystem-deployment-plan.md`. The ecosystem
is mostly-deployed-but-broken; root causes are infrastructure, not code
(gtcx-os is MPR 100/100 engine-confirmed).

## Done already (this program)

- **Capacity FIXED:** scaled `gtcx-staging` node group 2 → 4 (t3.large, max→6);
  scheduling unblocked. ~+$120/mo. Enable Cluster Autoscaler/Karpenter for flex.
- Corridor DB-SSL config fix committed (gtcx-os `66c4f701`) + staging secrets
  patched `sslmode=require → no-verify` (RDS `force_ssl=1`).

## Action items for fabric-os (owner + priority)

1. **[P1] compliance-os ghcr pull** — 15 pods `ImagePullBackOff` on
   `ghcr.io/gtcx-ecosystem/{caas,compliance-api}:0.1.0`. Pull secret
   `compliance-os-ghcr-pull` (ns compliance-os-staging) is 29d old → likely
   **expired GHCR token** or the `:0.1.0` tag was never published. Refresh the
   token / (re)publish. Distinct from the ECR (CodeBuild) lane.
2. **[P1] corridor CrashLoop** — sovereign + agx hang in `NestFactory.create`:
   an `onModuleInit` connect (prime suspect `redis-nonce-store.service.ts`)
   blocks with no timeout. Needs a bounded-timeout + in-memory fallback code fix
   in gtcx-os `shared/src/auth/redis-nonce-store.service.ts`, then image rebuild
   (CodeBuild) + rollout. (Note: this is separate from the DB-SSL fix above,
   which was a misdiagnosis corrected in the plan.)
3. **[P2] caas-postgres crash** — `staging-caas-postgres-0` exits 1 on
   `chmod /var/run/postgresql: Operation not permitted` — `readOnlyRootFilesystem`
   / securityContext vs a postgres container that needs write. Relax the
   securityContext for that pod or use a writable volume.
4. **[P2] ArgoCD reconcile** — `fabric-staging-root` is OutOfSync; sync now that
   capacity exists.
5. **[P2] CI note** — the GitHub Actions `startup_failure` on gtcx-ecosystem is a
   red herring (deploy lane is CodeBuild + ArgoCD); ignore or disable those
   workflows to remove noise.

## Cost (parallel, per the plan)

Apply for AWS Activate credits (near-zero applied); schedule non-prod off-hours
(testnet + staging) for ~$700–900/mo; reclaim 4 unattached EBS + 1 EIP.

## Definition of done

compliance-os pods pull + Ready; corridor pods Ready + `/api/health` 200;
ArgoCD Synced; then health-gated rollout waves → seed → demo creds → JTBD E2E →
seal (per the plan). Reply with an `outbound-ack` when picked up.
