---
title: ADR-002 — Data platform: Postgres system-of-record + pgvector + partitioned time-series
status: accepted
date: 2026-07-03
owner: fabric-os
document_type: architecture-decision-record
tier: critical
tags: ['documentation', 'architecture', 'data-platform']
review_cycle: on-change
---

# ADR-002 — Data platform: one-engine-first (Postgres + pgvector + partitioned time-series)

## Status

Accepted (2026-07-03).

## Context

The GTCX protocol stack needs three data dimensions beyond plain relational rows:

1. **System of record** — permits, clearances, custody, settlements, identity
   attestations. Every protocol service (sovereign CRX/SGX, AGX, TradePass,
   Veritas) is already TypeORM + PostgreSQL (`DATABASE_URL`), with staging-parity
   migrations in gtcx-os.
2. **Vector** — similarity/semantic retrieval over protocol artifacts:
   TradePass attestation/predicate search, GCI evidence retrieval, griot
   intelligence embeddings. Today only agent-RAG scratch exists (ChromaDB in
   bridge-os/baseline-os) — ungoverned and outside backup/WORM-audit scope.
3. **Time-series** — GeoTag location series (EKF multisource pings), VaultMark/
   SGX custody event streams, GCI score history, PvP settlement logs. Today these
   are plain tables with no partitioning or range-scan optimization.

Infra estate (verified): RDS **PostgreSQL 16.6** via `modules/database`
(parameter group `postgres16`, pg_stat_statements preloaded, logging per
AUDITABLE), wired in `environments/staging` and `environments/production`;
`environments/template` is the copy-per-deployment scaffold; multi-region,
backup (immutable), KMS-sovereign-signing, WORM-audit modules exist.

## Decision

**One engine first.** All three dimensions land on the existing RDS Postgres 16:

1. **System of record — RDS Postgres 16 (unchanged).** Per-environment DBs
   (`gtcx_<environment>`), migrations remain repo-owned (gtcx-os sovereign).
2. **Vector — `pgvector` extension on the same instance.** RDS PG16 supports
   `vector` natively (no preload). Protocol-grade embeddings live next to the
   rows they describe — governed, backed up, WORM-adjacent, one connection
   string. ChromaDB remains for agent-RAG scratch only; nothing
   compliance-relevant lives there.
3. **Time-series — native declarative partitioning + `pg_partman` + BRIN.**
   RDS PG16 supports `pg_partman` (maintenance scheduled via `pg_cron`, which
   requires `shared_preload_libraries` — now parameterized in
   `modules/database` with `cron.database_name` set). High-volume event tables
   (custody events, geo pings, score history) get range partitions by time +
   BRIN indexes on their timestamp columns.
4. **Environments — demo / staging / production.** `environments/demo`
   scaffolded from `template` (this change); staging + production already wired.

## Consequences

- **Zero new stateful services** for pilot→production scale: no separate vector
  DB or TSDB to operate, secure, back up, or pay for. One backup/restore story,
  one KMS/WORM posture, one connection secret per env.
- Module change requires a **DB reboot** on existing instances
  (`pending-reboot` parameters: shared_preload_libraries, cron.database_name).
- Extension enablement is a **gtcx-os migration** (`CREATE EXTENSION IF NOT
EXISTS vector / pg_partman / pg_cron`), guarded so local dev Postgres without
  the binaries degrades with a loud NOTICE instead of failing.
- BRIN + partitioning applied first to `sgx_custody_events`; conversion of
  other hot tables follows measured need, not speculation.

## Escape hatches (documented, not built)

- **Timestream** (or TimescaleDB self-hosted on the existing EKS) if event
  volume outgrows partitioned Postgres (signal: partition maintenance or
  range-scan latency becomes the bottleneck).
- **Dedicated vector store** (e.g. managed OpenSearch/pgvector read replicas)
  if ANN workloads contend with OLTP (signal: vector query p99 impacts
  settlement-path latency).

## References

- `modules/database/main.tf` (engine 16.6, parameter group changes in this ADR's commit)
- `environments/{demo,staging,production}` · gtcx-os sovereign migrations
- gtcx-os `docs/operations/gtm-ship-path.md` (SHIP-STAGING-ENV)
