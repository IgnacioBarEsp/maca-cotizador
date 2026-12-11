-- #268: the server instant at which each retention date of a record arrived, as a JSON object (field -> ISO instant).
-- The retention period runs from the later of the phone's date and this instant, so a phone with a slow clock cannot
-- make the retention clear data that arrived today. NULL for rows written before this change: they keep today's rule.
-- Additive only; reverting the code leaves the column unused.
ALTER TABLE records ADD COLUMN received TEXT;
