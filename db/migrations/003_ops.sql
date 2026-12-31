-- Aether Gym — staff operations app (replaces Google Sheets "Gym Operations")
-- IDs from the legacy sheets are kept as text primary keys.

CREATE TABLE IF NOT EXISTS ops_staff (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  phone         TEXT NOT NULL DEFAULT '',
  username      TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'attendant' CHECK (role IN ('owner', 'attendant', 'coach')),
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS ops_staff_name_lower_idx ON ops_staff (lower(name));
CREATE INDEX IF NOT EXISTS ops_staff_username_lower_idx ON ops_staff (lower(username));

CREATE TABLE IF NOT EXISTS ops_plans (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  monthly_rate      NUMERIC(12,2) NOT NULL DEFAULT 0,
  check_in_limit    INTEGER,
  features          TEXT NOT NULL DEFAULT '',
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  months            INTEGER NOT NULL DEFAULT 1,
  coaching_sessions INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS ops_plans_name_lower_idx ON ops_plans (lower(name));

CREATE TABLE IF NOT EXISTS ops_members (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  phone       TEXT NOT NULL DEFAULT '',
  email       TEXT NOT NULL DEFAULT '',
  plan_name   TEXT NOT NULL DEFAULT '',
  join_date   DATE,
  status      TEXT NOT NULL DEFAULT 'active',
  notes       TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  start_date  DATE,
  expiry_date DATE,
  rfid_uid    TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS ops_members_rfid_idx ON ops_members (rfid_uid) WHERE rfid_uid IS NOT NULL;
CREATE INDEX IF NOT EXISTS ops_members_phone_idx ON ops_members (phone);

CREATE TABLE IF NOT EXISTS ops_attendance (
  id             BIGSERIAL PRIMARY KEY,
  date           DATE NOT NULL,
  member_id      TEXT NOT NULL DEFAULT '',
  member_name    TEXT NOT NULL DEFAULT '',
  check_in_time  TIMESTAMPTZ,
  check_out_time TIMESTAMPTZ,
  staff_id       TEXT NOT NULL DEFAULT '',
  duration       TEXT NOT NULL DEFAULT '',
  notes          TEXT NOT NULL DEFAULT '',
  shift_id       TEXT NOT NULL DEFAULT '',
  fee            NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ops_attendance_shift_idx ON ops_attendance (shift_id);
CREATE INDEX IF NOT EXISTS ops_attendance_date_idx ON ops_attendance (date);
CREATE INDEX IF NOT EXISTS ops_attendance_member_idx ON ops_attendance (member_id);

CREATE TABLE IF NOT EXISTS ops_products (
  sku               TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  category          TEXT NOT NULL DEFAULT 'Other',
  quantity          INTEGER NOT NULL DEFAULT 0,
  min_stock         INTEGER NOT NULL DEFAULT 0,
  reorder_level     INTEGER NOT NULL DEFAULT 0,
  unit_cost         NUMERIC(12,2) NOT NULL DEFAULT 0,
  sale_price        NUMERIC(12,2) NOT NULL DEFAULT 0,
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  last_restock_date DATE
);

CREATE TABLE IF NOT EXISTS ops_inventory_transactions (
  id               TEXT PRIMARY KEY,
  sku              TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  quantity         INTEGER NOT NULL DEFAULT 0,
  previous_stock   INTEGER NOT NULL DEFAULT 0,
  new_stock        INTEGER NOT NULL DEFAULT 0,
  reason           TEXT NOT NULL DEFAULT '',
  reference_id     TEXT NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_name        TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ops_invt_sku_idx ON ops_inventory_transactions (sku, created_at DESC);

CREATE TABLE IF NOT EXISTS ops_sales (
  id             BIGSERIAL PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  date           DATE NOT NULL,
  member_id      TEXT NOT NULL DEFAULT 'WALK_IN',
  sku            TEXT NOT NULL,
  quantity       INTEGER NOT NULL DEFAULT 0,
  unit_price     NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_price    NUMERIC(12,2) NOT NULL DEFAULT 0,
  staff_id       TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT '',
  notes          TEXT NOT NULL DEFAULT '',
  time           TEXT NOT NULL DEFAULT '',
  shift_id       TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT '',
  product_name   TEXT NOT NULL DEFAULT '',
  correction_of  BIGINT
);
CREATE INDEX IF NOT EXISTS ops_sales_shift_idx ON ops_sales (shift_id);
CREATE INDEX IF NOT EXISTS ops_sales_date_idx ON ops_sales (date);

CREATE TABLE IF NOT EXISTS ops_shifts (
  id               TEXT PRIMARY KEY,
  staff_id         TEXT NOT NULL,
  staff_name       TEXT NOT NULL,
  start_time       TIMESTAMPTZ NOT NULL,
  end_time         TIMESTAMPTZ,
  walk_ins         INTEGER NOT NULL DEFAULT 0,
  member_check_ins INTEGER NOT NULL DEFAULT 0,
  items_sold       INTEGER NOT NULL DEFAULT 0,
  product_sales    NUMERIC(12,2) NOT NULL DEFAULT 0,
  walk_in_sales    NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_sales      NUMERIC(12,2) NOT NULL DEFAULT 0,
  cash_counted     NUMERIC(12,2),
  expected_cash    NUMERIC(12,2),
  cash_difference  NUMERIC(12,2),
  notes            TEXT NOT NULL DEFAULT '',
  status           TEXT NOT NULL DEFAULT 'OPEN',
  submitted_at     TIMESTAMPTZ,
  membership_sales NUMERIC(12,2) NOT NULL DEFAULT 0,
  coaching_sales   NUMERIC(12,2) NOT NULL DEFAULT 0,
  non_cash_sales   NUMERIC(12,2) NOT NULL DEFAULT 0,
  shift_expenses   NUMERIC(12,2) NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ops_shifts_staff_idx ON ops_shifts (staff_id);
CREATE INDEX IF NOT EXISTS ops_shifts_start_idx ON ops_shifts (start_time DESC);

CREATE TABLE IF NOT EXISTS ops_staff_expense_categories (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ops_expenses (
  id             TEXT PRIMARY KEY,
  date           DATE NOT NULL,
  category       TEXT NOT NULL DEFAULT '',
  description    TEXT NOT NULL DEFAULT '',
  amount         NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'Cash',
  notes          TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'ACTIVE',
  created_by     TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by     TEXT NOT NULL DEFAULT '',
  updated_at     TIMESTAMPTZ,
  shift_id       TEXT NOT NULL DEFAULT '',
  category_id    TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ops_expenses_date_idx ON ops_expenses (date DESC);
CREATE INDEX IF NOT EXISTS ops_expenses_shift_idx ON ops_expenses (shift_id);

CREATE TABLE IF NOT EXISTS ops_payments (
  id          TEXT PRIMARY KEY,
  date        DATE NOT NULL,
  member_id   TEXT NOT NULL DEFAULT '',
  amount      NUMERIC(12,2) NOT NULL DEFAULT 0,
  type        TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'PAID',
  due_date    DATE,
  notes       TEXT NOT NULL DEFAULT '',
  time        TEXT NOT NULL DEFAULT '',
  member_name TEXT NOT NULL DEFAULT '',
  item        TEXT NOT NULL DEFAULT '',
  method      TEXT NOT NULL DEFAULT '',
  staff_id    TEXT NOT NULL DEFAULT '',
  shift_id    TEXT NOT NULL DEFAULT '',
  ref_id      TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ops_payments_shift_idx ON ops_payments (shift_id);
CREATE INDEX IF NOT EXISTS ops_payments_date_idx ON ops_payments (date);
CREATE INDEX IF NOT EXISTS ops_payments_ref_idx ON ops_payments (ref_id);

CREATE TABLE IF NOT EXISTS ops_coaching_packages (
  id              TEXT PRIMARY KEY,
  date            DATE NOT NULL,
  time            TEXT NOT NULL DEFAULT '',
  member_id       TEXT NOT NULL DEFAULT '',
  client_name     TEXT NOT NULL DEFAULT '',
  package_name    TEXT NOT NULL DEFAULT '',
  sessions_total  INTEGER NOT NULL DEFAULT 0,
  sessions_used   INTEGER NOT NULL DEFAULT 0,
  coach           TEXT NOT NULL DEFAULT '',
  amount          NUMERIC(12,2) NOT NULL DEFAULT 0,
  method          TEXT NOT NULL DEFAULT '',
  staff_id        TEXT NOT NULL DEFAULT '',
  shift_id        TEXT NOT NULL DEFAULT '',
  status          TEXT NOT NULL DEFAULT 'ACTIVE',
  notes           TEXT NOT NULL DEFAULT '',
  last_used_at    TIMESTAMPTZ,
  price           NUMERIC(12,2) NOT NULL DEFAULT 0,
  expiry_date     DATE
);
CREATE INDEX IF NOT EXISTS ops_coaching_member_idx ON ops_coaching_packages (member_id);

CREATE TABLE IF NOT EXISTS ops_coaching_sessions (
  id              TEXT PRIMARY KEY,
  package_id      TEXT NOT NULL,
  date            DATE NOT NULL,
  time            TEXT NOT NULL DEFAULT '',
  client_name     TEXT NOT NULL DEFAULT '',
  coach           TEXT NOT NULL DEFAULT '',
  staff_id        TEXT NOT NULL DEFAULT '',
  shift_id        TEXT NOT NULL DEFAULT '',
  notes           TEXT NOT NULL DEFAULT '',
  status          TEXT NOT NULL DEFAULT 'COMPLETED',
  member_id       TEXT NOT NULL DEFAULT '',
  updated_at      TIMESTAMPTZ,
  used_after      INTEGER,
  remaining_after INTEGER
);
CREATE INDEX IF NOT EXISTS ops_csessions_pkg_idx ON ops_coaching_sessions (package_id);
CREATE INDEX IF NOT EXISTS ops_csessions_date_idx ON ops_coaching_sessions (date DESC);

CREATE TABLE IF NOT EXISTS ops_config (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ops_audit_log (
  id          BIGSERIAL PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  action      TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT '',
  entity_id   TEXT NOT NULL DEFAULT '',
  details     JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes       TEXT NOT NULL DEFAULT '',
  user_name   TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ops_audit_created_idx ON ops_audit_log (created_at DESC);

CREATE TABLE IF NOT EXISTS ops_sessions (
  token_hash   TEXT PRIMARY KEY,
  staff_id     TEXT NOT NULL REFERENCES ops_staff(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at   TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS ops_sessions_staff_idx ON ops_sessions (staff_id);

CREATE TABLE IF NOT EXISTS ops_login_attempts (
  username   TEXT PRIMARY KEY,
  fails      INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
