# Session tracked items — agent reference (Protocol 51)

> **Machine spec:** `baseline-os/pm/spec/session-tracked-items.json`  
> **Record:** `pnpm session:record` · **List taxonomy:** `pnpm session:record -- --list`  
> **Synthesize:** `pnpm session:open-items` → grouped `trackedItems` in witness

Every agent session tracks the **same item classes**. Record during work; inventory rolls up on milestones.

## Quick record

```bash
pnpm session:record -- --category bugs --type bug.found --summary "..." --refs STORY-ID --status open
pnpm session:record -- --category gems --type gem --summary "archive ≠ hand-off"
pnpm session:record -- --list    # full taxonomy
```

| Field        | Required              | Values                                           |
| ------------ | --------------------- | ------------------------------------------------ |
| `--category` | recommended           | see table below                                  |
| `--type`     | yes                   | category event type                              |
| `--summary`  | yes                   | one-line description                             |
| `--refs`     | when applicable       | story IDs, ticket IDs, SHAs                      |
| `--status`   | default `open`        | `open` · `resolved` · `deferred` · `wontfix`     |
| `--severity` | violations/flags/bugs | `critical` · `high` · `medium` · `low` · `watch` |

---

## Categories (what to track)

### featuresWorked — Features / stories worked

**Question:** What story, feature, or deliverable did we execute?

| Record when                                                                 | Event types                                                                                      |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| P22 story selected, implementation started, story done, story-linked commit | `feature.worked`, `feature.done`, `work.in_progress`, `work.done`, `p22.head`, `evidence.commit` |

```bash
pnpm session:record -- --category featuresWorked --type feature.worked --summary "SECAS witness composite restore" --refs SECAS-S2-01
```

---

### bugs — Bugs

**Question:** What defect, regression, or incorrect behavior was found or fixed?

| Record when                                                               | Event types                                |
| ------------------------------------------------------------------------- | ------------------------------------------ |
| test/gate failure from defect, operator report, fix committed, regression | `bug.found`, `bug.fixed`, `bug.regression` |

```bash
pnpm session:record -- --category bugs --type bug.found --summary "baseline start opaque P22" --refs BASELINE-START-P22-001 --severity high
```

---

### violations — Violations

**Question:** What protocol, conduct, governance, or spec rule was breached?

| Record when                                                              | Event types                                                                         |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| forbidden agent behavior, skipped gate, wrong-repo implement, spec drift | `violation.protocol`, `violation.conduct`, `violation.governance`, `violation.spec` |

```bash
pnpm session:record -- --category violations --type violation.protocol --summary "operator command dump without P27 attempt" --refs P27 --severity major
```

---

### flags — Flags

**Question:** What warning or risk is **not yet** a blocker?

| Record when                                                               | Event types                                                                           |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| partial gate pass, hygiene drift, security concern, tech debt, rate limit | `flag.ci`, `flag.security`, `flag.hygiene`, `flag.risk`, `flag.debt`, `flag.resource` |

```bash
pnpm session:record -- --category flags --type flag.ci --summary "validate-all 49/55 at interrupt" --refs SECAS-S2-01
```

---

### intakeItems — Intake items

**Question:** What new work candidate emerged for triage (not yet ZenHub-authoritative)?

| Record when                                                             | Event types                                                  |
| ----------------------------------------------------------------------- | ------------------------------------------------------------ |
| new INIT/XR mentioned, operator new initiative, signals-inbox candidate | `intake.candidate`, `intake.triage`, `intake.signal`, `idea` |

```bash
pnpm session:record -- --category intakeItems --type intake.candidate --summary "Protocol 51 fleet rollout" --refs INIT-SESSION-FORENSIC
```

---

### blockers — Blockers

**Question:** What **hard stop** prevents progress?

| Record when                                                         | Event types                                                                    |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Class S gate, missing creds, sibling repo blocker, vendor/human dep | `work.blocker`, `blocker.external`, `blocker.credential`, `blocker.cross-repo` |

```bash
pnpm session:record -- --category blockers --type blocker.credential --summary "aws kubectl denied" --status open
```

---

### ciInsights — CI / gate insights

**Question:** What did probes, gates, or CI report?

| Record when                                                       | Event types                                                               |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| ops:check, validate-all, lint/test, closure bar, settlement gates | `ci.finding`, `evidence.probe`, `evidence.gate`, `gate.pass`, `gate.fail` |

```bash
pnpm session:record -- --category ciInsights --type ci.finding --summary "ops:check exit 0"
```

---

### commits — Commits (auto + manual)

**Question:** What commits landed during this session?

Auto-captured from `git log --since session start` at `session:open-items`. Agent should also record micro-commits.

| Event types | `commit.session`, `commit.micro`, `evidence.commit` |

```bash
pnpm session:record -- --category commits --type commit.micro --summary "feat(sessions): taxonomy v1.1" --refs 4120fb3
```

---

### artifacts — Files & folders (auto + manual)

**Question:** What paths were created, modified, or deleted?

Auto-captured from `git log --name-status` + `git status --porcelain` at synthesis.

| Event types | `artifact.file.created`, `artifact.file.modified`, `artifact.file.deleted`, `artifact.folder`, `artifact.spec`, `artifact.protocol` |

```bash
pnpm session:record -- --category artifacts --type artifact.protocol --summary "P51 tracked-items taxonomy" --refs canon-os/docs/governance/protocols/51-session-forensic-synthesis/protocol.md
```

---

### protocolAdherence — Protocol observed / ignored

**Question:** Which protocols were followed, partially followed, or skipped?

Distinct from **violations** (breaches). Log both positive adherence and gaps.

| Event types | `protocol.observed`, `protocol.partial`, `protocol.ignored`, `protocol.skipped` |

```bash
pnpm session:record -- --category protocolAdherence --type protocol.observed --summary "P27 ops:check in-session exit 0" --refs P27
pnpm session:record -- --category protocolAdherence --type protocol.ignored --summary "skipped closure bar — inventory-only run"
```

---

### operatorSignals — Operator signals

**Question:** What did the operator direct, correct, or override?

| Event types | `operator.correction`, `operator.override`, `operator.stop`, `operator.steer` |

```bash
pnpm session:record -- --category operatorSignals --type operator.correction --summary "archive ≠ hand-off"
```

---

### decisions — Decisions

**Question:** What design or policy decisions were made?

| Event types | `decision.architecture`, `decision.policy`, `decision.scope` |

```bash
pnpm session:record -- --category decisions --type decision.policy --summary "open-items is inventory not hand-off"
```

---

### gems — Gems & learning

**Question:** What insight or pattern should the fleet retain?

| Record when                                                         | Event types                           |
| ------------------------------------------------------------------- | ------------------------------------- |
| operator policy correction, architecture decision, reusable pattern | `gem`, `pattern`, `query`, `learning` |

```bash
pnpm session:record -- --category gems --type gem --summary "open-items is inventory not hand-off"
```

---

### coordination — Coordination

**Question:** What cross-repo or handoff coordination occurred?

| Record when                                        | Event types                                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| inbound/outbound ticket, P24 handoff, bridge raise | `handoff.signal`, `coordination.inbound`, `coordination.outbound`, `coordination.bridge` |

```bash
pnpm session:record -- --category coordination --type coordination.outbound --summary "BASELINE-START-P22-001 to baseline-os" --refs BASELINE-START-P22-001
```

---

### approvals — Approvals pending

**Question:** What Class A or Class S human gate remains?

| Record when                                                | Event types                                                 |
| ---------------------------------------------------------- | ----------------------------------------------------------- |
| Class A ceremony, Class S sovereign, legal/vendor sign-off | `approval.class-a`, `approval.class-s`, `approval.deferred` |

```bash
pnpm session:record -- --category approvals --type approval.class-s --summary "vendor pen-test SOW countersign" --status open
```

---

## Synthesis output

`session:open-items` emits:

- `trackedItems.counts` — per-category totals
- `trackedItems.buckets` — grouped items for markdown + fleet rollup
- Markdown section **Tracked items by category**

## Measurement per session

| Metric                             | Source                                         |
| ---------------------------------- | ---------------------------------------------- |
| Count by category                  | `trackedItems.counts`                          |
| Commits                            | `git.artifacts.commitCount` + `commits` bucket |
| Paths created / modified / deleted | `git.artifacts` + `artifacts` bucket           |
| Protocols observed / ignored       | `trackedItems.measurement`                     |
| Open vs resolved                   | `status` on ledger events                      |
| Ledger depth                       | `ledger.events.length`                         |
| Transcript IDs                     | `transcript.mentionedIds`                      |

## Related

- P51 protocol · `canon-os/docs/governance/protocols/51-session-forensic-synthesis/protocol.md`
- P49 hand-off — interrupt continuity only; link inventory, do not substitute
- P43 intake — ZenHub SoR; `intakeItems` are candidates until triaged
