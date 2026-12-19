ALTER TABLE videos ADD COLUMN slot smallint;
UPDATE videos SET slot = ranked.n
FROM (
  SELECT owner, id,
    row_number() OVER (PARTITION BY owner ORDER BY expires_at, id) - 1 AS n
  FROM videos
) ranked
WHERE videos.owner = ranked.owner AND videos.id = ranked.id;
ALTER TABLE videos ALTER COLUMN slot SET NOT NULL;
CREATE UNIQUE INDEX videos_slot ON videos(owner, slot);
