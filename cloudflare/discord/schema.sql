CREATE TABLE IF NOT EXISTS discord_state (
  id INTEGER PRIMARY KEY CHECK(id=1),
  rev TEXT NOT NULL,
  body TEXT NOT NULL
);
INSERT OR IGNORE INTO discord_state VALUES (1,'init','{}');
