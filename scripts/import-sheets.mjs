// Imports the Google Sheet "Gym Operations" tabs into the ops_* tables.
// Usage (once):  node --env-file=.env.local scripts/import-sheets.mjs --replace
// Reads the shared Sheet via its CSV endpoint (or a local snapshot with --offline)
// and saves the raw CSV files under aethergym-files/sheet-export/ (gitignored).
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const SNAPSHOT_DIR = join(root, "aethergym-files", "sheet-export");
const SPREADSHEET_ID = process.env.OPS_SHEET_ID || "1migqveNYVIq-KuDJ4BNVzNHiHjPkeWq6jN-R8HJfw2A";

const args = new Set(process.argv.slice(2));
const replace = args.has("--replace");
const offline = args.has("--offline");

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set (run with --env-file=.env.local).");
  process.exit(1);
}

const SHEETS = [
  "Attendants",
  "Members",
  "Memberships",
  "Attendance",
  "Inventory",
  "InventoryTransactions",
  "Sales",
  "Shifts",
  "StaffExpenseCategories",
  "Expenses",
  "Payments",
  "Coaching",
  "CoachingSessions",
  "Config",
  "AuditLog",
];

const sql = postgres(url, {
  ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
  max: 1,
});

// ---------- CSV ----------

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (c !== "\r") {
      cell += c;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

async function loadSheet(name) {
  mkdirSync(SNAPSHOT_DIR, { recursive: true });
  const file = join(SNAPSHOT_DIR, `${name}.csv`);
  if (offline) {
    if (!existsSync(file)) throw new Error(`Missing snapshot ${file}`);
    return readFileSync(file, "utf8");
  }
  const sheetUrl = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(name)}`;
  const res = await fetch(sheetUrl);
  if (!res.ok) throw new Error(`Failed to fetch ${name}: HTTP ${res.status}`);
  const text = await res.text();
  if (text.trim().startsWith("<")) throw new Error(`Sheet ${name} is not shared as CSV (got HTML)`);
  writeFileSync(file, text, "utf8");
  return text;
}

function toObjects(csvText, name) {
  const rows = parseCsv(csvText.replace(/^\uFEFF/, ""));
  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r, i) => {
    const o = { __row: i + 2 }; // sheet row number (header is row 1)
    headers.forEach((h, j) => {
      o[h] = (r[j] ?? "").trim();
    });
    o.__sheet = name;
    return o;
  });
}

// ---------- Value helpers ----------

const s = (v) => (v == null ? "" : String(v).trim());
const orNull = (v) => (s(v) === "" ? null : s(v));
const int = (v, dflt = 0) => (s(v) === "" ? dflt : Math.trunc(Number(v)) || 0);
const intOrNull = (v) => (s(v) === "" ? null : Math.trunc(Number(v)) || 0);
const dec = (v, dflt = 0) => (s(v) === "" ? dflt : Number(v) || 0);
const decOrNull = (v) => (s(v) === "" ? null : Number(v) || 0);
const bool = (v) => v === true || s(v).toUpperCase() === "TRUE";

function unquote(v) {
  // gviz sometimes returns strings typed like ="0836..." or leading apostrophes.
  const x = s(v);
  if (x.startsWith("=") && x.includes('"')) return x.replace(/^="?|"?$/g, "");
  return x;
}

function dateOrNull(v) {
  const x = s(v);
  if (!x) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(x);
  if (!m) throw new Error(`Bad date "${x}"`);
  return `${m[1]}-${m[2]}-${m[3]}`;
}

function dateOrToday(v) {
  return dateOrNull(v) || new Date().toISOString().slice(0, 10);
}

function tsOrNull(v) {
  const x = s(v);
  if (!x) return null;
  if (!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/.test(x)) throw new Error(`Bad timestamp "${x}"`);
  return x.replace("T", " ").slice(0, 19);
}

/** Tagged helper: local Manila wall-clock string -> timestamptz. */
function tsSql(tx, local) {
  return local == null ? null : tx`(${local}::timestamp AT TIME ZONE 'Asia/Manila')`;
}

function jsonDetails(raw) {
  const x = s(raw);
  if (!x) return {};
  try {
    const parsed = JSON.parse(x);
    return parsed && typeof parsed === "object" ? parsed : { value: parsed };
  } catch {
    return { raw: x };
  }
}

// ---------- Import ----------

const data = {};
for (const name of SHEETS) {
  const csv = await loadSheet(name);
  data[name] = toObjects(csv, name);
  console.log(`fetched ${name}: ${data[name].length} rows`);
}

const existing = await sql`
  SELECT
    (SELECT count(*) FROM ops_staff)::int AS staff,
    (SELECT count(*) FROM ops_members)::int AS members
`;

if ((existing[0].staff > 0 || existing[0].members > 0) && !replace) {
  console.error("ops_* tables already contain data. Re-run with --replace to wipe and re-import.");
  await sql.end();
  process.exit(1);
}

const counts = {};

await sql.begin(async (tx) => {
  if (replace) {
    await tx`TRUNCATE ops_staff, ops_plans, ops_members, ops_attendance, ops_products,
      ops_inventory_transactions, ops_sales, ops_shifts, ops_staff_expense_categories,
      ops_expenses, ops_payments, ops_coaching_packages, ops_coaching_sessions,
      ops_config, ops_audit_log, ops_sessions, ops_login_attempts RESTART IDENTITY CASCADE`;
  }

  // Staff (Attendants)
  for (const r of data.Attendants) {
    if (!s(r.attendantId)) continue;
    await tx`
      INSERT INTO ops_staff (id, name, phone, username, password_hash, role, active, created_at, last_login)
      VALUES (${s(r.attendantId)}, ${s(r.name)}, ${s(r.phone)}, ${s(r.username)}, ${s(r.passwordHash)},
        ${["owner", "attendant", "coach"].includes(s(r.role)) ? s(r.role) : "attendant"},
        ${bool(r.active)}, ${tsSql(tx, tsOrNull(r.createdAt))}, ${tsSql(tx, tsOrNull(r.lastLogin))})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_staff = data.Attendants.filter((r) => s(r.attendantId)).length;

  // Membership plans
  let planN = 0;
  for (const r of data.Memberships) {
    if (!s(r.tierName)) continue;
    planN++;
    await tx`
      INSERT INTO ops_plans (id, name, monthly_rate, check_in_limit, features, active, created_at, months, coaching_sessions)
      VALUES (${`PLAN-${String(planN).padStart(3, "0")}`}, ${s(r.tierName)}, ${dec(r.monthlyRate)},
        ${intOrNull(r.checkInLimit)}, ${s(r.features)}, ${bool(r.active)}, ${tsSql(tx, tsOrNull(r.createdAt))},
        ${int(r.months, 1) || 1}, ${int(r.coachingSessions)})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_plans = planN;

  // Members
  for (const r of data.Members) {
    const id = s(r.memberId);
    if (!id) continue;
    await tx`
      INSERT INTO ops_members (id, name, phone, email, plan_name, join_date, status, notes,
        created_at, updated_at, start_date, expiry_date)
      VALUES (${id}, ${s(r.name)}, ${s(r.phone)}, ${s(r.email)}, ${s(r.membershipTier)},
        ${dateOrNull(r.joinDate)}, ${s(r.status) || "active"}, ${s(r.notes)},
        ${tsSql(tx, tsOrNull(r.createdAt))}, ${tsSql(tx, tsOrNull(r.updatedAt))},
        ${dateOrNull(r.startDate)}, ${dateOrNull(r.expiryDate)})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_members = data.Members.filter((r) => s(r.memberId)).length;

  // Attendance
  for (const r of data.Attendance) {
    if (!s(r.date) && !s(r.memberId)) continue;
    await tx`
      INSERT INTO ops_attendance (date, member_id, member_name, check_in_time, check_out_time, staff_id,
        duration, notes, shift_id, fee, payment_method)
      VALUES (${dateOrToday(r.date)}, ${s(r.memberId)}, ${s(r.memberName)},
        ${tsSql(tx, tsOrNull(r.checkInTime))}, ${tsSql(tx, tsOrNull(r.checkOutTime))},
        ${s(r.attendantId)}, ${s(r.duration)}, ${s(r.notes)}, ${s(r.shiftId)},
        ${dec(r.fee)}, ${s(r.paymentMethod)})
    `;
  }
  counts.ops_attendance = data.Attendance.length;

  // Inventory products
  for (const r of data.Inventory) {
    if (!s(r.sku)) continue;
    await tx`
      INSERT INTO ops_products (sku, name, category, quantity, min_stock, reorder_level, unit_cost,
        sale_price, active, last_restock_date)
      VALUES (${s(r.sku)}, ${s(r.name)}, ${s(r.category) || "Other"}, ${int(r.quantity)},
        ${int(r.minStock)}, ${int(r.reorderLevel)}, ${dec(r.unitCost)}, ${dec(r.salePrice)},
        ${bool(r.active)}, ${dateOrNull(r.lastRestockDate)})
      ON CONFLICT (sku) DO NOTHING
    `;
  }
  counts.ops_products = data.Inventory.filter((r) => s(r.sku)).length;

  // Inventory transactions
  for (const r of data.InventoryTransactions) {
    if (!s(r.transactionId)) continue;
    await tx`
      INSERT INTO ops_inventory_transactions (id, sku, transaction_type, quantity, previous_stock,
        new_stock, reason, reference_id, created_at, user_name)
      VALUES (${s(r.transactionId)}, ${s(r.sku)}, ${s(r.transactionType)}, ${int(r.quantity)},
        ${int(r.previousStock)}, ${int(r.newStock)}, ${s(r.reason)}, ${s(r.referenceId)},
        ${tsSql(tx, tsOrNull(r.createdAt))}, ${s(r.user)})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_inventory_transactions = data.InventoryTransactions.filter((r) => s(r.transactionId)).length;

  // Sales (line items) with correction-of row mapping
  const saleIdByRow = new Map();
  for (const r of data.Sales) {
    if (!s(r.transactionId) && !s(r.sku)) continue;
    let correctionOf = null;
    const corr = s(r.correctionOf);
    if (corr !== "") {
      if (/^\d+$/.test(corr)) correctionOf = saleIdByRow.get(Number(corr)) ?? null;
      else correctionOf = null;
    }
    const inserted = await tx`
      INSERT INTO ops_sales (transaction_id, date, member_id, sku, quantity, unit_price, total_price,
        staff_id, payment_method, notes, time, shift_id, status, product_name, correction_of)
      VALUES (${s(r.transactionId)}, ${dateOrToday(r.date)}, ${s(r.memberId) || "WALK_IN"}, ${s(r.sku)},
        ${int(r.quantity)}, ${dec(r.unitPrice)}, ${dec(r.totalPrice)}, ${s(r.attendantId)},
        ${s(r.paymentMethod)}, ${s(r.notes)}, ${s(r.time)}, ${s(r.shiftId)}, ${s(r.status)},
        ${s(r.productName)}, ${correctionOf})
      RETURNING id
    `;
    saleIdByRow.set(r.__row, inserted[0].id);
  }
  counts.ops_sales = data.Sales.length;

  // Shifts
  for (const r of data.Shifts) {
    if (!s(r.shiftId)) continue;
    const open = !s(r.endTime);
    await tx`
      INSERT INTO ops_shifts (id, staff_id, staff_name, start_time, end_time, walk_ins,
        member_check_ins, items_sold, product_sales, walk_in_sales, total_sales, cash_counted,
        expected_cash, cash_difference, notes, status, submitted_at, membership_sales,
        coaching_sales, non_cash_sales, shift_expenses)
      VALUES (${s(r.shiftId)}, ${s(r.attendantId)}, ${s(r.attendantName)}, ${tsSql(tx, tsOrNull(r.startTime))},
        ${tsSql(tx, tsOrNull(r.endTime))}, ${int(r.walkIns)}, ${int(r.memberCheckIns)},
        ${int(r.itemsSold)}, ${dec(r.productSales)}, ${dec(r.walkInSales)}, ${dec(r.totalSales)},
        ${decOrNull(r.cashCounted)}, ${decOrNull(r.expectedCash)}, ${decOrNull(r.cashDifference)},
        ${s(r.notes)}, ${s(r.status) || (open ? "OPEN" : "CLOSED")},
        ${tsSql(tx, tsOrNull(r.submittedAt))}, ${dec(r.membershipSales)}, ${dec(r.coachingSales)},
        ${dec(r.nonCashSales)}, ${dec(r.shiftExpenses)})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_shifts = data.Shifts.filter((r) => s(r.shiftId)).length;

  // Staff expense categories
  for (const r of data.StaffExpenseCategories) {
    if (!s(r.categoryId)) continue;
    await tx`
      INSERT INTO ops_staff_expense_categories (id, name, active, created_at, updated_at)
      VALUES (${s(r.categoryId)}, ${s(r.name)}, ${bool(r.active)},
        ${tsSql(tx, tsOrNull(r.createdAt))}, ${tsSql(tx, tsOrNull(r.updatedAt))})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_staff_expense_categories = data.StaffExpenseCategories.filter((r) => s(r.categoryId)).length;

  // Expenses
  for (const r of data.Expenses) {
    if (!s(r.expenseId)) continue;
    await tx`
      INSERT INTO ops_expenses (id, date, category, description, amount, payment_method, notes,
        status, created_by, created_at, updated_by, updated_at, shift_id, category_id)
      VALUES (${s(r.expenseId)}, ${dateOrToday(r.date)}, ${s(r.category)}, ${s(r.description)},
        ${dec(r.amount)}, ${s(r.paymentMethod) || "Cash"}, ${s(r.notes)}, ${s(r.status) || "ACTIVE"},
        ${s(r.createdBy)}, ${tsSql(tx, tsOrNull(r.createdAt))}, ${s(r.updatedBy)},
        ${tsSql(tx, tsOrNull(r.updatedAt))}, ${s(r.shiftId)}, ${s(r.categoryId)})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_expenses = data.Expenses.filter((r) => s(r.expenseId)).length;

  // Payments
  for (const r of data.Payments) {
    if (!s(r.paymentId)) continue;
    await tx`
      INSERT INTO ops_payments (id, date, member_id, amount, type, status, due_date, notes, time,
        member_name, item, method, staff_id, shift_id, ref_id)
      VALUES (${s(r.paymentId)}, ${dateOrToday(r.date)}, ${s(r.memberId)}, ${dec(r.amount)},
        ${s(r.type)}, ${s(r.status) || "PAID"}, ${dateOrNull(r.dueDate)}, ${s(r.notes)},
        ${s(r.time)}, ${s(r.memberName)}, ${s(r.item)}, ${s(r.method)}, ${s(r.attendantId)},
        ${s(r.shiftId)}, ${s(r.refId)})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_payments = data.Payments.filter((r) => s(r.paymentId)).length;

  // Coaching packages
  for (const r of data.Coaching) {
    if (!s(r.packageId)) continue;
    const paid = dec(r.amount);
    const price = s(r.price) === "" ? paid : dec(r.price);
    const total = int(r.sessionsTotal);
    const used = int(r.sessionsUsed);
    const status = s(r.status) || (used >= total ? "DONE" : "ACTIVE");
    await tx`
      INSERT INTO ops_coaching_packages (id, date, time, member_id, client_name, package_name,
        sessions_total, sessions_used, coach, amount, method, staff_id, shift_id, status, notes,
        last_used_at, price, expiry_date)
      VALUES (${s(r.packageId)}, ${dateOrToday(r.date)}, ${s(r.time)}, ${s(r.memberId)},
        ${s(r.clientName)}, ${s(r.packageName)}, ${total}, ${used}, ${s(r.coach)}, ${paid},
        ${s(r.method)}, ${s(r.attendantId)}, ${s(r.shiftId)}, ${status}, ${s(r.notes)},
        ${tsSql(tx, tsOrNull(r.lastUsedAt))}, ${price}, ${dateOrNull(r.expiryDate)})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_coaching_packages = data.Coaching.filter((r) => s(r.packageId)).length;

  // Coaching sessions
  for (const r of data.CoachingSessions) {
    if (!s(r.sessionId)) continue;
    await tx`
      INSERT INTO ops_coaching_sessions (id, package_id, date, time, client_name, coach, staff_id,
        shift_id, notes, status, member_id, updated_at, used_after, remaining_after)
      VALUES (${s(r.sessionId)}, ${s(r.packageId)}, ${dateOrToday(r.date)}, ${s(r.time)},
        ${s(r.clientName)}, ${s(r.coach)}, ${s(r.attendantId)}, ${s(r.shiftId)}, ${s(r.notes)},
        ${s(r.status) || "COMPLETED"}, ${s(r.memberId)}, ${tsSql(tx, tsOrNull(r.updatedAt))},
        ${intOrNull(r.usedAfter)}, ${intOrNull(r.remainingAfter)})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  counts.ops_coaching_sessions = data.CoachingSessions.filter((r) => s(r.sessionId)).length;

  // Config
  for (const r of data.Config) {
    if (!s(r.key)) continue;
    await tx`
      INSERT INTO ops_config (key, value, updated_at)
      VALUES (${s(r.key)}, ${s(r.value)}, ${tsSql(tx, tsOrNull(r.lastModified))})
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at
    `;
  }
  counts.ops_config = data.Config.filter((r) => s(r.key)).length;

  // Audit log
  for (const r of data.AuditLog) {
    if (!s(r.timestamp) && !s(r.action)) continue;
    await tx`
      INSERT INTO ops_audit_log (created_at, action, entity_type, entity_id, details, notes, user_name)
      VALUES (${tsSql(tx, tsOrNull(r.timestamp))}, ${s(r.action)}, ${s(r.entityType)},
        ${s(r.entityId)}, ${tx.json(jsonDetails(r.details))}, ${s(r.notes)}, ${s(r.user)})
    `;
  }
  counts.ops_audit_log = data.AuditLog.length;
});

// Verify counts from the database.
const tables = Object.keys(counts);
console.log("\nImported rows:");
for (const t of tables) {
  const [row] = await sql.unsafe(`SELECT count(*)::int AS n FROM ${t}`);
  const ok = row.n === counts[t] ? "ok" : `MISMATCH (sheet ${counts[t]})`;
  console.log(`  ${t.padEnd(32)} ${String(row.n).padStart(5)}  ${ok}`);
}

const [totals] = await sql`
  SELECT
    (SELECT count(*)::int FROM ops_members) AS members,
    (SELECT count(*)::int FROM ops_sales) AS sales,
    (SELECT count(*)::int FROM ops_attendance) AS attendance,
    (SELECT coalesce(sum(amount), 0)::numeric FROM ops_payments WHERE upper(status) <> 'VOID') AS payments_total
`;
console.log(`\nMembers: ${totals.members}, sales lines: ${totals.sales}, attendance: ${totals.attendance}, payments total: ${totals.payments_total}`);
console.log("Import complete.");

await sql.end();
