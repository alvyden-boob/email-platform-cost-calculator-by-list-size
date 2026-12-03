-- Email Marketing Cost Calculator — initial schema.
-- Shipsite platform tables (sessions, users, events, contact messages,
-- payment orders) plus this site's own saved-scenario table.

CREATE TABLE IF NOT EXISTS shipsite_users (
  sub        TEXT PRIMARY KEY,
  email      TEXT NOT NULL,
  name       TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id         TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  user_sub   TEXT NOT NULL,
  user_email TEXT,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON shipsite_sessions(token_hash);

CREATE TABLE IF NOT EXISTS shipsite_events (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  path        TEXT,
  props       TEXT,
  occurred_at TEXT NOT NULL,
  sid         TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_occurred ON shipsite_events(occurred_at);

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id         TEXT PRIMARY KEY,
  path       TEXT,
  payload    TEXT,
  created_at TEXT NOT NULL
);

-- The payment platform's references: one row per order the provider reports.
CREATE TABLE IF NOT EXISTS shipsite_orders (
  id           TEXT PRIMARY KEY,
  provider     TEXT NOT NULL,
  provider_ref TEXT,
  user_sub     TEXT,
  buyer_email  TEXT,
  tier_id      TEXT NOT NULL,
  amount_usd   REAL,
  status       TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  updated_at   TEXT
);
CREATE INDEX IF NOT EXISTS idx_orders_user ON shipsite_orders(user_sub, status);

-- Saved comparison scenarios (paid plans; the free tier saves none).
CREATE TABLE IF NOT EXISTS scenarios (
  id             TEXT PRIMARY KEY,
  user_sub       TEXT NOT NULL,
  name           TEXT,
  platforms      TEXT,
  contacts       INTEGER NOT NULL,
  sends          INTEGER,
  billing_period TEXT,
  inputs         TEXT,
  result         TEXT,
  created_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scenarios_user ON scenarios(user_sub, created_at);

-- Monthly usage counters for entitlements the Worker enforces.
CREATE TABLE IF NOT EXISTS usage_counters (
  user_sub        TEXT NOT NULL,
  month           TEXT NOT NULL,
  calculations    INTEGER NOT NULL DEFAULT 0,
  exports         INTEGER NOT NULL DEFAULT 0,
  scenarios_saved INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_sub, month)
);
