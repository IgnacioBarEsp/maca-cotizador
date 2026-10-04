-- Idempotent linking (finding of the device tests): a retried or double-tapped link from the same
-- installation must not create another device. Each installation sends a random installId once.
ALTER TABLE devices ADD COLUMN install_id TEXT;

CREATE UNIQUE INDEX devices_active_install ON devices (uid, install_id)
  WHERE install_id IS NOT NULL AND revoked_at IS NULL;
