-- Run after schema.sql. Tracks commands sent from the website to the ESP32.
BEGIN;

CREATE TYPE command_type AS ENUM (
  'PUMP_SET', 'IRRIGATION_START', 'IRRIGATION_CYCLE_START', 'IRRIGATION_STOP', 'GARDEN_MODE_SET'
);
CREATE TYPE command_status AS ENUM ('PENDING', 'SENT', 'ACKED', 'FAILED', 'EXPIRED');

CREATE TABLE device_commands (
  id             BIGSERIAL      PRIMARY KEY,
  type           command_type   NOT NULL,
  payload        JSONB          NOT NULL DEFAULT '{}'::jsonb,
  status         command_status NOT NULL DEFAULT 'PENDING',
  requested_by   BIGINT         REFERENCES users (id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ    NOT NULL DEFAULT now(),
  expires_at     TIMESTAMPTZ    NOT NULL,
  sent_at        TIMESTAMPTZ,
  acked_at       TIMESTAMPTZ,
  result_message TEXT
);

CREATE INDEX idx_device_commands_pending ON device_commands (id) WHERE status = 'PENDING';
CREATE INDEX idx_device_commands_created ON device_commands (created_at DESC);

COMMIT;
