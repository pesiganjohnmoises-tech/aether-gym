# Staff Ops PWA + Sheets Migration — Design

Date: 2026-12-31
Status: Approved (conversation)

## Intent

Replace the Google Apps Script + Google Sheets gym operations app
(`GymApp-GoogleAppScript/Code.gs` + `Index.html`) with a staff-only,
mobile-first PWA inside AetherGymWebsite, backed by Neon Postgres. Same
functionality, existing Google Sheet data imported, public site untouched.

## Goals

- Staff-only PWA at `/ops`: owner, attendant, coach roles with server-side
  permission checks matching `Code.gs`.
- Postgres schema covering all 15 sheets; existing data (including staff
  password hashes) imported so day-one behavior matches.
- Mobile-first screens: attendant desk (shift, walk-ins, sales, memberships,
  staff expenses), coach sessions, owner dashboard/members/sales/coaching/
  expenses/inventory/shifts/staff/reports/settings/activity.
- Zero downtime for the public website; planned cutover from the Sheet.
- Hook for future RFID time-in (`rfid_uid` on members).

## Non-goals (v1)

Member-facing app, offline write queue, live Google Sheets sync, app store
distribution, RFID hardware integration, retirement of `/admin`.

## Constraints

- Next.js 16 App Router (`cacheComponents: true`), Tailwind v4, `postgres.js`,
  Neon free tier, Vercel hosting. Business timezone `Asia/Manila`.
- No new dependencies unless justified. Node 26 runs `.ts` tests natively with
  `node --test`.
- All money as `numeric(12,2)`, rounded with cent math (`money()`).
- Public pages and `/admin` must keep building and working unchanged.

## Architecture

- Route group `app/ops/(app)/...` guarded by session; `app/ops/login` public.
- Server Components render data; forms post to Server Actions in
  `lib/ops/actions.ts`. Errors/success redirect back with `?error=`/`?msg=`.
- `lib/ops/`:
  - `dates.ts` — pure Manila date/time/money/range helpers.
  - `password.ts` — scrypt hash + legacy Apps Script SHA-256 verify.
  - `auth.ts` — DB sessions (hashed token, httpOnly cookie), login throttle.
  - `core.ts` — config, plans, staff categories, audit, payments, shift stats.
  - feature modules `members.ts`, `inventory.ts`, `shifts.ts`, `sales.ts`,
    `coaching.ts`, `expenses.ts`, `staff.ts`, `reports.ts`.
- Writes that touch multiple rows run in `sql.begin` transactions
  (`SELECT ... FOR UPDATE` where stock/cash can race), replacing `LockService`.
- PWA: `app/ops/manifest.ts`, `public/ops-sw.js`, manifest metadata in
  `app/ops/layout.tsx`.

## Data model (prefix `ops_`)

`ops_staff`, `ops_plans`, `ops_members`, `ops_attendance`, `ops_products`,
`ops_inventory_transactions`, `ops_sales`, `ops_shifts`,
`ops_staff_expense_categories`, `ops_expenses`, `ops_payments`,
`ops_coaching_packages`, `ops_coaching_sessions`, `ops_config`,
`ops_audit_log`, plus `ops_sessions`, `ops_login_attempts`.

Legacy IDs preserved (`MEM-…`, `SHIFT-…`); sales get a real serial line id,
corrections reference `correction_of`.

## Business rules ported from Code.gs

- Expiry: `start + months − 1 day` (calendar month clamp); renewal starts the
  day after expiry unless lapsed, then today.
- Member status: INACTIVE / ACTIVE / EXPIRING_SOON / EXPIRED with `days`.
- Shift math: cash default for blank retail methods, expected cash = cash
  sales − cash expenses, coaching/membership payments split by method, void
  rules.
- Coaching: oldest active package first, statuses ACTIVE/DONE/EXPIRED,
  partial payments and balances, session decrement/complete.
- Sale corrections: void original, append corrected line, adjust stock and
  inventory transactions.
- Every mutation writes an audit log entry.

## Import & cutover

`scripts/import-sheets.mjs` pulls each tab from the read-only Google Sheets
CSV endpoint (`gviz/tq?tqx=out:csv&sheet=<name>`), snapshots CSVs to
`aethergym-files/sheet-export/` (gitignored), truncates `ops_*` only with
`--replace`, inserts all rows inside one transaction, maps old correction row
numbers, and prints row counts. Cutover: verify preview → close shift →
freeze old app → rerun import → switch. Old Sheet stays as archive.

## Auth

- Verify imported legacy `sha256(password+salt):salt` hashes; upgrade to
  `scrypt` on first successful login.
- Sessions: 32-byte random token, SHA-256 hash stored in `ops_sessions`,
  12h expiry (DB expiry refreshes as the user is active), cookie `aether_ops`
  (httpOnly, secure in prod, lax).
- Throttle: 5 failed logins per username → 5 minute lockout.

## RFID (later)

Nullable unique `rfid_uid` on `ops_members` now; reader endpoint added later.
