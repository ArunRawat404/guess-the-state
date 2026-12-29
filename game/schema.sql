-- One counted score per player per day. About six small writes per player: three for the score, three for theme counts.
CREATE TABLE IF NOT EXISTS plays (
  day TEXT NOT NULL, pid TEXT NOT NULL, state TEXT NOT NULL, round INTEGER NOT NULL, score INTEGER NOT NULL,
  PRIMARY KEY (day, pid)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS states (
  state TEXT PRIMARY KEY, plays INTEGER NOT NULL DEFAULT 0, points INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
-- By round: how many players got each of the five headlines right (q0 to q4), and how many ended on each score (s0 to s5).
CREATE TABLE IF NOT EXISTS rounds (
  round INTEGER PRIMARY KEY, plays INTEGER NOT NULL DEFAULT 0,
  q0 INTEGER NOT NULL DEFAULT 0, q1 INTEGER NOT NULL DEFAULT 0, q2 INTEGER NOT NULL DEFAULT 0,
  q3 INTEGER NOT NULL DEFAULT 0, q4 INTEGER NOT NULL DEFAULT 0,
  s0 INTEGER NOT NULL DEFAULT 0, s1 INTEGER NOT NULL DEFAULT 0, s2 INTEGER NOT NULL DEFAULT 0,
  s3 INTEGER NOT NULL DEFAULT 0, s4 INTEGER NOT NULL DEFAULT 0, s5 INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS reports (
  round INTEGER NOT NULL, q INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (round, q)
) WITHOUT ROWID;
-- How many people start, finish, share and switch in each theme. "link" is 1 when they came from a friend's link.
CREATE TABLE IF NOT EXISTS events (
  day TEXT NOT NULL, event TEXT NOT NULL, theme TEXT NOT NULL, link INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, theme, link)
) WITHOUT ROWID;
