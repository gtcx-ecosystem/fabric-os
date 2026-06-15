---
title: 'Fabric-os Ops operationalization — Phase 1 implementation plan'
status: current
date: '2026-06-15'
owner: fabric-os
role: project-lead
tier: operating
review_cycle: on-change
tags: ['operations', 'workstream', 'plan']
document_type: plan
---

## Fabric-os Ops operationalization — Phase 1 implementation plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Create the ops workstream operating layer for fabric-os: a triage overlay, a status witness generator, and a real current sprint plan.

**Architecture:** `ops/pm/ops-triage.json` is the canonical ops backlog (the generated `ops/pm/backlog.json` is product-roadmap sourced). `platform/scripts/ops-status-write.mjs` merges triage + active story + cross-repo refs into `audit/evidence/ops-status-latest.json`. `workstream/sprints/current.md` is the human-readable sprint plan.

**Tech Stack:** Node.js ESM, `node:fs`, `node:test`, `pnpm` scripts.

---

### Task 1: Add package.json scripts

**Files:**

- Modify: `package.json`

- [ ] Add the following scripts next to `ops:check`:

```json
    "ops:status:write": "node platform/scripts/ops-status-write.mjs --write",
    "ops:status:check": "node platform/scripts/ops-status-write.mjs",
    "ops:backlog:check": "node platform/scripts/ops-status-write.mjs --check-triage"
```

- [ ] Validate JSON: `node -e "JSON.parse(require('fs').readFileSync('package.json'))"`
- [ ] Commit: `git add package.json && git commit -m "chore(ops): add ops-status script stubs"`

---

### Task 2: Create `ops/pm/ops-triage.json`

**Files:**

- Create: `ops/pm/ops-triage.json`

- [ ] Populate it with every open ops work item, including cross-repo refs from `ops/pm/backlog.json`. Required fields per item: `id`, `title`, `lane`, `priority`, `status`, `owner`, `blockedBy`, `acceptance`, `witness`, `nextAction`. The committed file in this repo is the reference implementation.
- [ ] Validate JSON and commit: `git add ops/pm/ops-triage.json && git commit -m "chore(ops): add ops-triage overlay for fabric-os workstream"`

---

### Task 3: Create `platform/scripts/ops-status-write.mjs`

**Files:**

- Create: `platform/scripts/ops-status-write.mjs`

- [ ] Read `ops/pm/ops-triage.json` as the canonical item list.
- [ ] Inherit active story from `ops/pm/backlog.json` if not already triaged.
- [ ] Add cross-repo refs from `ops/pm/backlog.json` if not already triaged (flag as untriaged).
- [ ] Validate required fields; items with missing fields are `untriaged`.
- [ ] Group items by lane and status, build blocker list, and write `audit/evidence/ops-status-latest.json` when `--write` is passed.
- [ ] Exit non-zero if any untriaged item exists.
- [ ] The committed script in this repo is the reference implementation.
- [ ] Commit: `git add platform/scripts/ops-status-write.mjs && git commit -m "feat(ops): add ops-status witness generator"`

---

### Task 4: Add tests

**Files:**

- Create: `platform/scripts/tests/ops-status-write.test.mjs`

- [ ] Test missing triage file, untriaged item detection, complete triage pass, witness write, active-story inheritance, and unknown cross-repo ref detection. The committed test file is the reference implementation.
- [ ] Run: `node --test platform/scripts/tests/ops-status-write.test.mjs`
- [ ] Commit: `git add platform/scripts/tests/ops-status-write.test.mjs && git commit -m "test(ops): add ops-status witness tests"`

---

### Task 5: Update `workstream/sprints/current.md`

**Files:**

- Modify: `workstream/sprints/current.md`

- [ ] Replace the placeholder with the active sprint plan covering goals, P0 blockers, in-flight, ready, blocked/waiting, and weekly rhythm. The committed file is the reference implementation.
- [ ] Commit: `git add workstream/sprints/current.md && git commit -m "docs(ops): active sprint plan for fabric-os Ops"`

---

### Task 6: Verify and refresh witness

- [ ] Run:

```bash
pnpm ops:status:write
pnpm ops:status:check
pnpm ops:backlog:check
node --test platform/scripts/tests/ops-status-write.test.mjs
```

- [ ] Commit witness: `git add audit/evidence/ops-status-latest.json && git commit -m "chore(ops): refresh ops-status witness"`

---

## Spec coverage

| Spec requirement         | Task            |
| ------------------------ | --------------- |
| Triage overlay           | Task 2          |
| Status witness generator | Task 3          |
| Active sprint plan       | Task 5          |
| Triage validation        | Task 3 + Task 4 |
| Weekly rhythm            | Task 5          |
