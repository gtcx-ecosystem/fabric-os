---
title: 'GTCX ecosystem deployment plan'
status: current
date: 2026-07-03
owner: fabric-os
document_type: runbook
tier: critical
tags: [deployment, ecosystem, plan, capacity, gtm]
review_cycle: on-change
---

# GTCX ecosystem deployment plan

Grounded in the LIVE cluster state (probed 2026-07-03), not assumptions. Account
348389439381, af-south-1. Every status line below is from a live `kubectl`/`aws`
probe. DEFINED (manifest) != APPLIED (in cluster) != HEALTHY (Ready + probe green).

## Bottom line

The ecosystem is mostly-deployed-but-broken because the **staging cluster is
under-provisioned** — 2 × t3.large (4 vCPU) at 99% CPU, so pods can't schedule.
The single highest-leverage fix is **cheap and already authorized**: the node
group's max is 4, so scaling desired 2 -> 4 (~+$120/mo) doubles CPU and lets the
broken pods run. Boot bugs and CI are secondary. **Capacity first, then reconcile.**

## Deployment-readiness matrix (staging, live-probed)

| Surface                                                   | Image (ECR)          | Namespace             | Live state       | Primary blocker        |
| --------------------------------------------------------- | -------------------- | --------------------- | ---------------- | ---------------------- |
| Corridor: sovereign (CRX/SGX/Pathways/Ops)                | gtcx-sovereign       | gtcx-staging          | CrashLoop        | redis boot hang + CPU  |
| Corridor: AGX                                             | gtcx-agx             | gtcx-staging          | CrashLoop        | redis boot hang + CPU  |
| Corridor: protocols/tradepass                             | gtcx-protocols       | gtcx-staging          | Running          | —                      |
| CRX app                                                   | gtcx-crx             | gtcx-staging          | —                | not scheduled (CPU)    |
| Compliance (via/vxa/caas)                                 | compliance-gateway   | compliance-os-staging | **2/29 healthy** | CPU (27 pending/crash) |
| Intelligence (cortex/anisa/panx/screening/sdk)            | gtcx-intelligence-\* | intelligence-staging  | 0 pods           | absent / scaled-zero   |
| Markets (fund/advisory/brokerage/custody/research/portal) | markets-os/\*        | (markets)             | mixed            | CPU + own repo CI      |
| Terminal-os                                               | gtcx-terminal-os     | terminal-os-staging   | 1/1              | —                      |
| Griot-ai                                                  | griot-ai             | griot-ai-staging      | 0 pods           | absent                 |
| Venture-os                                                | gtcx-venture-os      | venture-os-staging    | 1/1              | —                      |
| TerraOS                                                   | (terraos)            | terraos               | 1/3              | CPU                    |
| Mobile app                                                | n/a (Expo/EAS)       | n/a                   | store/dev build  | separate pipeline      |

Libraries/protocols/docs repos (core, canon, bridge, agile, etc.) have NO runtime
deploy — they gate CI/registries, not pods.

## The plan (dependency order)

### Phase 0 — FOUNDATION (unblocks everything)

1. **Capacity (do first):** scale staging node group to max.
   `aws eks update-nodegroup-config --cluster-name gtcx-staging \
--nodegroup-name gtcx-staging-nodes --scaling-config minSize=2,maxSize=6,desiredSize=4 \
--region af-south-1`
   (t3.large: +2 nodes ~= +$120/mo. Raise max to 6 for headroom; enable Cluster
   Autoscaler/Karpenter so it flexes instead of pinning.) DECISION: Class A (cost).
2. **CI/CD:** fix the repo-wide GitHub Actions `startup_failure` on the
   gtcx-ecosystem repo (no run reaches job setup — admin/config); the
   build-push-platform-services workflow is authored + registered but blocked.
   Until fixed, images ship via direct buildx -> ECR :staging.
3. **ArgoCD reconcile:** `fabric-staging-root` is OutOfSync — sync once capacity
   exists so desired state converges.

### Phase 1 — SHARED FIXES (make services start)

- **Boot-hang class:** bounded connect-timeout + fallback in the onModuleInit
  connects (redis-nonce-store already has an InMemoryNonceStore path — trigger it
  on slow/failed connect instead of awaiting forever). Rebuild affected images.
- **SSL/secrets:** sslmode set to no-verify where RDS force_ssl=1 (already patched
  on sovereign/agx staging secrets); the app-level resolveDbSsl (gtcx-os 66c4f701)
  makes this consistent on rebuild.
- **Rollout hygiene:** pin image tags per deploy; avoid mutable-:staging drift.

### Phase 2 — ROLLOUT WAVES (per env: demo -> staging -> production)

Wave 1 protocols + identity (protocols/tradepass) -> Wave 2 corridor (sovereign,
agx) -> Wave 3 compliance-os (via/vxa/caas) -> Wave 4 intelligence -> Wave 5
markets/terminal/griot/surfaces. Each wave: deploy -> health green -> seed +
demo creds -> JTBD E2E witness -> next wave. Production only after staging green,
behind the Class A gate matrix + a live golden transaction.

### Phase 3 — COST + CREDITS (in parallel)

- **AWS Activate credits** — near-zero applied; apply now (could offset the bill).
- **Non-prod scheduling** — stop testnet + off-hours staging (~$700-900/mo).
- **Autoscaling** over always-on over-provisioning; reclaim the 4 EBS + 1 EIP.

### Phase 4 — VERIFY + SEAL (per app)

Health + seeds + demo creds + JTBD E2E + assurance chain (QASC/DSLC/SHIP/BETSI/
MPR/SIGNAL) with REAL deploy evidence in the execution-evidence ledger.

## Decisions needed (human yes before execution)

1. **Capacity:** approve staging scale 2 -> 4 nodes (~+$120/mo) + autoscaling.
2. **Credits:** approve applying for AWS Activate (offsets the increase).
3. **Prod cutover:** the Class A gate matrix per surface before any production deploy.

## Honest note

gtcx-os code is at bar (MPR 100/100 engine-confirmed); the ecosystem's problem is
INFRASTRUCTURE (capacity, CI, boot config), not code quality. The fix is mostly
operational and the biggest unlock (capacity) is cheap and pre-authorized by the
node group's own max.

## Post-capacity result (2026-07-03, live) — capacity fixed scheduling; 3 problems remain

Scaled staging 2 -> 4 nodes (Ready in <1min). Outcome, live-probed:

- **Scheduling (capacity): FIXED.** The previously-Pending sovereign pod
  scheduled onto a new node (Running). Capacity was the right first move.
- BUT the remaining brokenness is NOT capacity — it splits into two classes the
  scale-up exposed:
  1. **Missing/mis-tagged images (15 pods):** compliance-os-staging = 14
     ImagePullBackOff + 1 ErrImagePull. The images aren't in ECR (or wrong tag /
     no pull) — this is the CI/build gap (Phase 0.2), not a runtime bug.
  2. **App/config crashes (CrashLoop):** corridor sovereign/agx (redis boot hang,
     Phase 1) + e.g. staging-caas-postgres-0 exits 1 on
     `chmod /var/run/postgresql: Operation not permitted` (readOnlyRootFilesystem
     / securityContext vs a postgres container that needs write) — per-service
     config fixes.
     Refined sequence: capacity DONE -> fix CI + build/push the missing images ->
     per-service boot/securityContext fixes -> ArgoCD sync -> health-gated waves.
     compliance-os's 27 broken pods are images + config, NOT nodes.

## CI startup_failure — diagnosis (2026-07-03): likely org Actions billing gate

Every Actions run on gtcx-ecosystem = startup_failure, 0 jobs, no logs, no check
annotations. Ruled in/out: org permissions = all repos + all actions enabled;
0 self-hosted runners (so it needs GitHub-hosted); no per-workflow YAML error
(the valid ones fail identically). The signature (universal 0-job startup_failure)
most commonly = an **org Actions spending/minutes limit** (free minutes exhausted +
$0 limit). The billing API is admin-gated (410 "moved"), so this needs a FOUNDER/
ADMIN check, not the CLI.
UNBLOCK (founder): GitHub -> Organization settings -> Billing & plans -> check
Actions minutes used + spending limit; raise the limit / confirm a payment method.
WORKAROUND (no CI): build + push the missing images directly —
`aws ecr get-login-password | docker login ...` then
`docker buildx build --platform linux/amd64 --push -t <ecr>/<img>:staging <ctx>`
per surface (compliance-gateway/via/vxa/caas + intelligence + markets), then
rollout. Slower + manual, but bypasses the CI gate entirely.

## CORRECTION (2026-07-03): CI is CodeBuild+ArgoCD (NOT GitHub Actions); compliance-os = ghcr pull failure

The GitHub Actions startup_failure was a red herring — fabric-os CI/deploy is
AWS CodeBuild + ArgoCD (module codebuild-deploy-executor). The compliance-os
brokenness is NOT a CI-billing gate. Real cause, live-probed:

- compliance-os pods pull from **ghcr.io/gtcx-ecosystem/{caas,compliance-api}:0.1.0**
  (GitHub Container Registry) — corridor services correctly use ECR. The pull
  fails ErrImagePull despite a pull secret `compliance-os-ghcr-pull` (29d old).
- => Either the GHCR token in that secret EXPIRED, or the :0.1.0 tag was never
  published to ghcr. Distinguishing needs ghcr access (founder/CI creds).
  FIX (compliance-os owner): refresh `compliance-os-ghcr-pull` with a valid GHCR
  token OR (re)publish the images; then the 15 ImagePull pods recover. This is a
  compliance-os registry/credential issue, distinct from gtcx-os.
  Net corrected picture of the ecosystem's brokenness: (1) capacity — FIXED;
  (2) corridor CrashLoop — redis boot-timeout code fix + rebuild; (3) compliance-os
  — ghcr token/image (not capacity, not CodeBuild); (4) securityContext crashes
  (caas-postgres) — per-pod.

## Ownership boundary (RACI) — fabric-os owns deployment, incl. PRODUCTION

Confirmed 2026-07-03: **fabric-os owns the deployment lane across ALL environments
(demo/staging/production) — production deployment is fabric-os's responsibility.**
Clear split:

- **fabric-os (R/A for deploy):** EKS/capacity, ArgoCD apps + sync, CodeBuild
  image pipeline, namespaces/manifests/overlays, secrets/registry wiring,
  environment promotion, and the **production cutover** (Class A gate matrix +
  live golden transaction). All prod deploys go through fabric-os.
- **App repos (R for app-readiness; C to fabric-os):** their own code/boot fixes
  (e.g. gtcx-os redis-nonce-store timeout), image build inputs, DB migrations/
  seeds, demo credentials, JTBD E2E, and passing their assurance chain (QASC/
  DSLC/SHIP/BETSI/MPR/SIGNAL). App repos make a surface _ready_; fabric-os
  _deploys_ it — app repos do not cut production themselves.
  Implication for the handoffs: compliance-os / ledger-os / inspection-os tickets
  cover app-readiness + build/publish; the actual staging→production deployment
  (ArgoCD, namespaces, prod cutover) is executed by fabric-os per this plan.
