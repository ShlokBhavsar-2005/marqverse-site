-- Dashboard data. Money is whole rupees, dates are YYYY-MM-DD and months YYYY-MM (India time).
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS attempts (ip TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS attempts_at ON attempts (at);

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, package TEXT, fee INTEGER NOT NULL DEFAULT 0, joined TEXT,
  status TEXT NOT NULL DEFAULT 'active', reels INTEGER, posts INTEGER, phone TEXT, notes TEXT,
  opening INTEGER NOT NULL DEFAULT 0, -- received before the dashboard was used
  from_month TEXT NOT NULL            -- monthly charges are added from this month on
);
-- What a client owes: one row a month for the package (id = client:month), plus any extra charge
CREATE TABLE IF NOT EXISTS charges (id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE CASCADE, month TEXT NOT NULL, amount INTEGER NOT NULL, what TEXT);
CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE CASCADE, date TEXT NOT NULL, amount INTEGER NOT NULL, note TEXT);
CREATE TABLE IF NOT EXISTS expenses (id TEXT PRIMARY KEY, client_id TEXT REFERENCES clients (id) ON DELETE SET NULL, date TEXT NOT NULL, amount INTEGER NOT NULL, what TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tasks (id TEXT PRIMARY KEY, client_id TEXT REFERENCES clients (id) ON DELETE SET NULL, title TEXT NOT NULL, due TEXT, done INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS content (id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE CASCADE, type TEXT NOT NULL, title TEXT, status TEXT NOT NULL DEFAULT 'pending', date TEXT, time TEXT, link TEXT);
CREATE TABLE IF NOT EXISTS shoots (id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE CASCADE, title TEXT, status TEXT NOT NULL DEFAULT 'upcoming', date TEXT, time TEXT, model TEXT, model_fee INTEGER, model_paid_on TEXT, content_id TEXT REFERENCES content (id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS ads (id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients (id) ON DELETE CASCADE, month TEXT NOT NULL, name TEXT, spend INTEGER NOT NULL DEFAULT 0, leads INTEGER, bookings INTEGER, revenue INTEGER, content_id TEXT REFERENCES content (id) ON DELETE SET NULL);

-- Reels, posts, client logos and the brand video on the public site
CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, about TEXT, pos INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, src TEXT NOT NULL, preview TEXT, poster TEXT, ratio REAL, dark INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS files (key TEXT PRIMARY KEY, size INTEGER NOT NULL, at INTEGER NOT NULL);
