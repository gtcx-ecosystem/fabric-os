-- =============================================================================
-- Fabric external demo seed data — replay protection and audit witness story
-- =============================================================================
-- Demo-grade synthetic rows only. Refuses nothing by itself; the seed runner
-- refuses production before loading this file.
-- =============================================================================

INSERT INTO gtcx_audit.replay_events (
  event_id,
  timestamp_ms,
  event_type,
  nonce,
  did,
  reason,
  code,
  region,
  request_id,
  device_id,
  clock_skew_ms,
  acceptance_window_ms,
  is_delayed_offline_replay,
  created_at
) VALUES
  (
    '00000000-0000-4000-8000-000000000101',
    1783036800000,
    'replay.accepted',
    'demo-nonce-accepted-001',
    'did:gtcx:demo:producer:001',
    'Offline queue envelope verified; nonce first seen.',
    'REPLAY_OK',
    'global-south',
    'demo-request-accepted-001',
    'demo-device-field-001',
    42000,
    900000,
    true,
    '2026-07-03T08:00:00Z'
  ),
  (
    '00000000-0000-4000-8000-000000000102',
    1783036860000,
    'replay.rejected',
    'demo-nonce-accepted-001',
    'did:gtcx:demo:producer:001',
    'Duplicate nonce rejected before downstream settlement path.',
    'REPLAY_NONCE',
    'global-south',
    'demo-request-rejected-001',
    'demo-device-field-001',
    44000,
    900000,
    true,
    '2026-07-03T08:01:00Z'
  )
ON CONFLICT (event_id) DO NOTHING;
