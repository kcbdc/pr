CREATE TABLE IF NOT EXISTS guestbook (
 id TEXT PRIMARY KEY,
 nick TEXT NOT NULL CHECK(length(nick) BETWEEN 1 AND 24),
 msg TEXT NOT NULL CHECK(length(msg) BETWEEN 1 AND 300),
 date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS guestbook_date ON guestbook(date DESC);
CREATE INDEX IF NOT EXISTS guestbook_duplicate ON guestbook(nick,msg,date);
