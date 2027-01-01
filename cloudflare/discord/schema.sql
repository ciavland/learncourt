CREATE TABLE IF NOT EXISTS discord_state (
  id INTEGER PRIMARY KEY CHECK(id=1),
  rev TEXT NOT NULL,
  body TEXT NOT NULL
);
INSERT OR IGNORE INTO discord_state VALUES (1,'init','{}');

-- Accessible only to the coach tooling and the verified parent DM.
CREATE TABLE IF NOT EXISTS evening_checks (
 day TEXT PRIMARY KEY,
 questions TEXT NOT NULL,
 grades TEXT NOT NULL DEFAULT '[]',
 pdf TEXT,
 CHECK (json_valid(questions) AND json_valid(grades))
);
