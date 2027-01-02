-- Owner Treasury: opening Cash/GCash balances and manual adjustments.
-- Automatic income/expenses come from existing ops_* tables; no duplication here.

CREATE TABLE IF NOT EXISTS ops_treasury_settings (
  id            TEXT PRIMARY KEY CHECK (id = 'default'),
  opening_date  DATE NOT NULL,
  opening_cash  NUMERIC(12,2) NOT NULL DEFAULT 0,
  opening_gcash NUMERIC(12,2) NOT NULL DEFAULT 0,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by    TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS ops_treasury_adjustments (
  id           TEXT PRIMARY KEY,
  date         DATE NOT NULL,
  account      TEXT NOT NULL CHECK (account IN ('Cash', 'GCash')),
  amount       NUMERIC(12,2) NOT NULL CHECK (amount <> 0),
  reason       TEXT NOT NULL DEFAULT '',
  notes        TEXT NOT NULL DEFAULT '',
  status       TEXT NOT NULL DEFAULT 'ACTIVE',
  created_by   TEXT NOT NULL DEFAULT '',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  voided_by    TEXT NOT NULL DEFAULT '',
  voided_at    TIMESTAMPTZ,
  void_reason  TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ops_treasury_adj_date_idx ON ops_treasury_adjustments (date, created_at);
CREATE INDEX IF NOT EXISTS ops_treasury_adj_status_idx ON ops_treasury_adjustments (status);
