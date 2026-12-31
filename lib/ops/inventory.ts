import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import { audit } from "./core";
import { dateStr, formatManilaDateTime, id_, money, num, str, todayManila } from "./dates";
import type { OpsUser, ProductView } from "./types";

export function stockStatus(qty: number, threshold: number): ProductView["status"] {
  if (qty <= 0) return "OUT";
  if (qty <= Math.max(1, Math.floor(threshold / 2))) return "CRITICAL";
  if (qty <= threshold) return "LOW";
  return "GOOD";
}

export function productView(r: any): ProductView {
  const qty = num(r.quantity);
  const threshold = num(r.reorder_level);
  return {
    sku: str(r.sku),
    name: str(r.name),
    category: str(r.category) || "Other",
    qty,
    price: num(r.sale_price),
    threshold,
    active: !!r.active,
    status: stockStatus(qty, threshold),
    lastRestock: dateStr(r.last_restock_date),
  };
}

export async function listProducts(activeOnly = true, sql: Db = opsDb()): Promise<ProductView[]> {
  const rows: any[] = await sql`SELECT * FROM ops_products ORDER BY name`;
  return rows
    .filter((r) => str(r.sku) && (!activeOnly || r.active))
    .map(productView);
}

export async function allProducts(sql: Db = opsDb()): Promise<ProductView[]> {
  return listProducts(false, sql);
}

type TxInput = {
  type: string;
  change: number;
  prev: number;
  ref?: string;
  reason?: string;
};

async function stockTx(sql: Db, sku: string, t: TxInput, user: OpsUser | null, id?: string) {
  await sql`
    INSERT INTO ops_inventory_transactions (id, sku, transaction_type, quantity, previous_stock,
      new_stock, reason, reference_id, created_at, user_name)
    VALUES (${id || id_("INVT")}, ${sku}, ${t.type}, ${t.change}, ${t.prev}, ${t.prev + t.change},
      ${t.reason || ""}, ${t.ref || ""}, now(), ${user ? user.name : ""})
  `;
}

export async function saveProduct(user: OpsUser, req: any) {
  const name = str(req.name);
  const category = str(req.category) || "Other";
  const price = Number(req.price);
  const threshold = Math.floor(Number(req.threshold));
  if (!name) throw new OpsError("Please enter a product name.");
  if (!(price > 0)) throw new OpsError("Please enter a price greater than 0.");
  if (!(threshold >= 0)) throw new OpsError("Low-stock alert must be 0 or more.");

  const sql = opsDb();
  if (!str(req.sku)) {
    const qty = Math.floor(num(req.qty));
    if (qty < 0) throw new OpsError("Starting stock cannot be negative.");
    const sku = id_("PROD");
    await sql.begin(async (tx) => {
      const t = tx as unknown as Db;
      await t`
        INSERT INTO ops_products (sku, name, category, quantity, min_stock, reorder_level, unit_cost,
          sale_price, active, last_restock_date)
        VALUES (${sku}, ${name}, ${category}, ${qty}, ${threshold}, ${threshold}, 0, ${money(price)},
          TRUE, ${todayManila()})
      `;
      if (qty > 0) await stockTx(t, sku, { type: "INITIAL", change: qty, prev: 0, reason: "Starting stock" }, user);
      await audit(t, user, "PRODUCT_ADDED", "Product", sku, `Added product ${name} at ₱${price} with ${qty} in stock`);
    });
    return { sku, name };
  }

  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_products WHERE sku = ${str(req.sku)} FOR UPDATE`;
    const p = rows[0];
    if (!p) throw new OpsError("Product not found.");
    const active = req.active !== false;
    const changes: string[] = [];
    if (name !== str(p.name)) changes.push(`name ${p.name} → ${name}`);
    if (category !== str(p.category)) changes.push(`category ${str(p.category) || "—"} → ${category}`);
    if (money(price) !== num(p.sale_price)) changes.push(`price ₱${num(p.sale_price)} → ₱${price}`);
    if (threshold !== num(p.reorder_level)) changes.push(`low-stock alert ${num(p.reorder_level)} → ${threshold}`);
    if (active !== !!p.active) changes.push(active ? "reactivated" : "deactivated");
    if (!changes.length) throw new OpsError("Nothing was changed.");

    await t`
      UPDATE ops_products
      SET name = ${name}, category = ${category}, sale_price = ${money(price)},
          reorder_level = ${threshold}, min_stock = ${threshold}, active = ${active}
      WHERE sku = ${p.sku}
    `;
    await audit(t, user, "PRODUCT_UPDATED", "Product", String(p.sku), `${name}: ${changes.join(", ")}`);
    return { sku: String(p.sku), name };
  });
}

export async function restock(user: OpsUser, req: any) {
  const qty = Math.floor(Number(req.qty));
  if (!(qty > 0)) throw new OpsError("Enter how many you are adding.");
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_products WHERE sku = ${str(req.sku)} FOR UPDATE`;
    const p = rows[0];
    if (!p) throw new OpsError("Product not found.");
    const prev = num(p.quantity);
    const next = prev + qty;
    await t`UPDATE ops_products SET quantity = ${next}, last_restock_date = ${todayManila()} WHERE sku = ${p.sku}`;
    await stockTx(t, String(p.sku), { type: "RESTOCK", change: qty, prev, reason: str(req.note) }, user);
    await audit(t, user, "RESTOCK", "Product", String(p.sku), `Restocked ${p.name}: ${prev} → ${next}`, null, str(req.note));
    return { name: str(p.name), qty: next };
  });
}

export async function adjustStock(user: OpsUser, req: any) {
  const count = Math.floor(Number(req.count));
  const reason = str(req.reason);
  if (!(count >= 0) || str(req.count) === "") throw new OpsError("Enter the actual number in stock.");
  if (!reason) throw new OpsError("Please give a reason for the adjustment.");
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const rows: any[] = await t`SELECT * FROM ops_products WHERE sku = ${str(req.sku)} FOR UPDATE`;
    const p = rows[0];
    if (!p) throw new OpsError("Product not found.");
    const prev = num(p.quantity);
    if (count === prev) throw new OpsError(`Stock is already ${prev}.`);
    await t`UPDATE ops_products SET quantity = ${count} WHERE sku = ${p.sku}`;
    await stockTx(t, String(p.sku), { type: "ADJUSTMENT", change: count - prev, prev, reason }, user);
    await audit(t, user, "STOCK_ADJUSTED", "Product", String(p.sku), `Adjusted ${p.name} stock: ${prev} → ${count}`, null, reason);
    return { name: str(p.name), qty: count };
  });
}

export async function stockHistory(sku: string, sql: Db = opsDb()) {
  const rows: any[] = await sql`
    SELECT * FROM ops_inventory_transactions
    WHERE sku = ${sku}
    ORDER BY created_at DESC, id DESC
    LIMIT 60
  `;
  return rows.map((t) => ({
    when: formatManilaDateTime(t.created_at),
    type: str(t.transaction_type),
    change: num(t.quantity),
    prev: num(t.previous_stock),
    next: num(t.new_stock),
    reason: str(t.reason),
    user: str(t.user_name),
  }));
}
