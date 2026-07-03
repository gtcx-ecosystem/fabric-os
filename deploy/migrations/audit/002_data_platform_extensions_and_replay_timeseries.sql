-- =============================================================================
-- GTCX Data Platform Alignment — ADR-002 guarded extensions + replay time-series
-- =============================================================================
-- ADR-002 keeps Postgres 16 as the system of record, with pgvector for governed
-- vector storage and pg_partman/pg_cron for measured time-series partitioning.
--
-- This migration is deliberately guarded: local/dev Postgres images often do
-- not ship every extension binary. Missing binaries produce a loud NOTICE and
-- continue so migration chains remain portable. Production RDS support is
-- verified and enabled by the fabric-os Terraform database module.
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS gtcx_audit;

DO $$
BEGIN
  BEGIN
    CREATE EXTENSION IF NOT EXISTS vector;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'ADR-002 data-platform extension unavailable: vector (%). Continuing without vector columns because no fabric-owned vector consumer is registered in this repo.', SQLERRM;
  END;

  BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_partman;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'ADR-002 data-platform extension unavailable: pg_partman (%). Continuing with BRIN indexes; partition maintenance remains disabled for this environment.', SQLERRM;
  END;

  BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'ADR-002 data-platform extension unavailable: pg_cron (%). Continuing without scheduled partition maintenance in this environment.', SQLERRM;
  END;
END
$$;

DO $$
BEGIN
  IF to_regclass('gtcx_audit.replay_events') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_replay_events_created_at_brin
      ON gtcx_audit.replay_events USING BRIN (created_at);

    CREATE INDEX IF NOT EXISTS idx_replay_events_timestamp_ms_brin
      ON gtcx_audit.replay_events USING BRIN (timestamp_ms);

    COMMENT ON INDEX gtcx_audit.idx_replay_events_created_at_brin IS
      'ADR-002: append-heavy replay audit time-series range scans by created_at.';

    COMMENT ON INDEX gtcx_audit.idx_replay_events_timestamp_ms_brin IS
      'ADR-002: append-heavy replay audit time-series range scans by client timestamp_ms.';
  ELSE
    RAISE NOTICE 'gtcx_audit.replay_events does not exist yet; skipping replay BRIN indexes.';
  END IF;
END
$$;

DO $$
BEGIN
  IF to_regclass('public.audit_records') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_audit_records_created_at_brin
      ON public.audit_records USING BRIN (created_at);

    CREATE INDEX IF NOT EXISTS idx_audit_records_timestamp_brin
      ON public.audit_records USING BRIN (timestamp);

    COMMENT ON INDEX public.idx_audit_records_created_at_brin IS
      'ADR-002: append-heavy audit record time-series range scans by created_at.';

    COMMENT ON INDEX public.idx_audit_records_timestamp_brin IS
      'ADR-002: append-heavy audit record time-series range scans by audit timestamp.';
  ELSE
    RAISE NOTICE 'public.audit_records does not exist in this database; skipping audit_records BRIN indexes.';
  END IF;
END
$$;

COMMENT ON SCHEMA gtcx_audit IS
  'Fabric audit schema aligned to ADR-002: Postgres system-of-record, guarded pgvector/partitioning extensions, BRIN time-series access paths.';
