CREATE TABLE footprints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nickname TEXT NOT NULL,
  score INTEGER NOT NULL,
  -- The opening and every choice, as JSON: {"openingId": "bus", "picks": [0, 2, 1]}
  path TEXT NOT NULL,
  -- Milliseconds since 1970, UTC
  created_at INTEGER NOT NULL,
  -- Salted hash of the sender's address, only used for the rate limit
  source TEXT NOT NULL
);

CREATE INDEX footprints_by_time ON footprints (created_at);
CREATE INDEX footprints_by_source ON footprints (source, created_at);
