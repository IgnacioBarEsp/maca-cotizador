-- #268: the server instant at which each retention date of a record arrived, as a JSON object
-- (field -> {"v": the phone's date, "at": the server instant}). The retention period runs from the later of the
-- phone's date and that instant, so a phone with a slow clock cannot make the retention clear data that arrived today.
-- NULL for rows written before this change: they keep today's rule.
ALTER TABLE records ADD COLUMN received TEXT;

-- The last change_log seq before #268. A record written after it without a matching entry came through code that does
-- not keep the column (a reverted Worker): its period runs from that write in change_log, never from the phone alone.
INSERT OR IGNORE INTO meta (key, value) SELECT 'received_since_seq', CAST(COALESCE(MAX(seq), 0) AS TEXT) FROM change_log;

-- Additive only. On a revert keep this file: backups taken after it carry the column, and a restore builds D1 from
-- these migrations. Reverting the code alone leaves the column and the meta row unused.
