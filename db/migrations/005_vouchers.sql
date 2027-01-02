-- Seasonal voucher codes (5-character random codes) and their redemptions.

CREATE TABLE IF NOT EXISTS ops_vouchers (
  id                 TEXT PRIMARY KEY,
  code               TEXT NOT NULL,
  discount_type      TEXT NOT NULL CHECK (discount_type IN ('amount', 'percent')),
  discount_value     NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
  applies_walkin     BOOLEAN NOT NULL DEFAULT FALSE,
  applies_membership BOOLEAN NOT NULL DEFAULT FALSE,
  valid_from         DATE NOT NULL,
  valid_until        DATE NOT NULL,
  max_uses           INTEGER CHECK (max_uses IS NULL OR max_uses >= 1),
  active             BOOLEAN NOT NULL DEFAULT TRUE,
  notes              TEXT NOT NULL DEFAULT '',
  created_by         TEXT NOT NULL DEFAULT '',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by         TEXT NOT NULL DEFAULT '',
  updated_at         TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS ops_vouchers_code_lower_idx ON ops_vouchers (lower(code));

CREATE TABLE IF NOT EXISTS ops_voucher_redemptions (
  id               TEXT PRIMARY KEY,
  voucher_id       TEXT NOT NULL REFERENCES ops_vouchers(id) ON DELETE RESTRICT,
  code             TEXT NOT NULL,
  date             DATE NOT NULL,
  kind             TEXT NOT NULL CHECK (kind IN ('walkin', 'membership_new', 'membership_renew')),
  reference_id     TEXT NOT NULL DEFAULT '',
  member_id        TEXT NOT NULL DEFAULT '',
  member_name      TEXT NOT NULL DEFAULT '',
  shift_id         TEXT NOT NULL DEFAULT '',
  original_amount  NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_amount  NUMERIC(12,2) NOT NULL DEFAULT 0,
  final_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
  status           TEXT NOT NULL DEFAULT 'ACTIVE',
  staff_id         TEXT NOT NULL DEFAULT '',
  staff_name       TEXT NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  voided_at        TIMESTAMPTZ,
  void_reason      TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS ops_vouchers_red_voucher_idx ON ops_voucher_redemptions (voucher_id);
CREATE INDEX IF NOT EXISTS ops_vouchers_red_reference_idx ON ops_voucher_redemptions (reference_id);
CREATE INDEX IF NOT EXISTS ops_vouchers_red_date_idx ON ops_voucher_redemptions (date DESC);
