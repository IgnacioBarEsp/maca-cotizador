-- A retired key remains reserved, including after KV deletion, so a late sync cannot point to a deleted photo.
CREATE TABLE photo_retirement (
  key TEXT PRIMARY KEY,
  unreferenced_since INTEGER NOT NULL,
  retired_at INTEGER
);

CREATE VIEW photo_references AS
SELECT json_extract(fields, '$.photoKey') AS key FROM records
  WHERE deleted_at IS NULL AND json_type(fields, '$.photoKey') = 'text'
UNION ALL
SELECT json_extract(fields, '$.sharePhotoKey') FROM records
  WHERE deleted_at IS NULL AND json_type(fields, '$.sharePhotoKey') = 'text'
UNION ALL
SELECT image.value FROM records, json_each(
  CASE WHEN json_valid(json_extract(fields, '$.imageKeys')) THEN json_extract(fields, '$.imageKeys') ELSE '[]' END
) AS image
  WHERE deleted_at IS NULL AND image.type = 'text';

-- Use the same transaction as the record write. A candidate that briefly regains a reference
-- starts its grace period again, even if the reference disappears before the next sweep.
CREATE TRIGGER photo_reference_insert AFTER INSERT ON records
WHEN NEW.deleted_at IS NULL AND (
  json_type(NEW.fields, '$.photoKey') = 'text' OR json_type(NEW.fields, '$.sharePhotoKey') = 'text'
  OR json_type(NEW.fields, '$.imageKeys') = 'text'
)
BEGIN
  SELECT RAISE(ABORT, 'photo_key_retired') WHERE EXISTS (
    SELECT 1 FROM photo_retirement WHERE retired_at IS NOT NULL AND (
      key = json_extract(NEW.fields, '$.photoKey') OR key = json_extract(NEW.fields, '$.sharePhotoKey')
      OR key IN (SELECT value FROM json_each(json_extract(NEW.fields, '$.imageKeys')))
    )
  );
  DELETE FROM photo_retirement WHERE retired_at IS NULL AND (
    key = json_extract(NEW.fields, '$.photoKey') OR key = json_extract(NEW.fields, '$.sharePhotoKey')
    OR key IN (SELECT value FROM json_each(json_extract(NEW.fields, '$.imageKeys')))
  );
END;

CREATE TRIGGER photo_reference_update AFTER UPDATE OF fields, deleted_at ON records
WHEN NEW.deleted_at IS NULL AND (
  json_type(NEW.fields, '$.photoKey') = 'text' OR json_type(NEW.fields, '$.sharePhotoKey') = 'text'
  OR json_type(NEW.fields, '$.imageKeys') = 'text'
)
BEGIN
  SELECT RAISE(ABORT, 'photo_key_retired') WHERE EXISTS (
    SELECT 1 FROM photo_retirement WHERE retired_at IS NOT NULL AND (
      key = json_extract(NEW.fields, '$.photoKey') OR key = json_extract(NEW.fields, '$.sharePhotoKey')
      OR key IN (SELECT value FROM json_each(json_extract(NEW.fields, '$.imageKeys')))
    )
  );
  DELETE FROM photo_retirement WHERE retired_at IS NULL AND (
    key = json_extract(NEW.fields, '$.photoKey') OR key = json_extract(NEW.fields, '$.sharePhotoKey')
    OR key IN (SELECT value FROM json_each(json_extract(NEW.fields, '$.imageKeys')))
  );
END;
