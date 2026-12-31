import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import { audit, isCash, staffNamesMap, VOID } from "./core";
import { addDays, dateStr, id_, money, num, rangeFor, str, todayManila } from "./dates";
import { allProducts, listProducts } from "./inventory";
import type { OpsUser } from "./types";

export async function listSales(req: any) {
  const sql = opsDb();
  const today = todayManila();
  const r = rangeFor(
    str(req.period) || "custom",
    str(req.from) || addDays(today, -6),
    str(req.to) || today,
  );

  const productRows: any[] = await sql`SELECT sku, name, category FROM ops_products`;
  const inv: Record<string, { name: string; category: string }> = {};
  productRows.forEach((p) => {
    inv[str(p.sku)] = { name: str(p.name), category: str(p.category) || "Other" };
  });
  const staff = await staffNamesMap(sql);

  const rawLines: any[] = await sql`
    SELECT * FROM ops_sales
    WHERE date >= ${r.from} AND date <= ${r.to} AND transaction_id <> ''
    ORDER BY date DESC, time DESC, id DESC
  `;
  const skuFilter = str(req.sku);
  const staffFilter = str(req.staffId);
  const catFilter = str(req.category);
  const showVoid = !!req.showVoid;

  const lines = rawLines
    .filter((l) => !skuFilter || str(l.sku) === skuFilter)
    .filter((l) => !staffFilter || str(l.staff_id) === staffFilter)
    .filter((l) => !catFilter || (inv[str(l.sku)] && inv[str(l.sku)].category === catFilter))
    .filter((l) => showVoid || str(l.status) !== VOID)
    .map((l) => ({
      id: Number(l.id),
      date: dateStr(l.date),
      time: str(l.time).slice(0, 5),
      sku: str(l.sku),
      product: str(l.product_name) || (inv[str(l.sku)] && inv[str(l.sku)].name) || str(l.sku),
      category: inv[str(l.sku)] ? inv[str(l.sku)].category : "",
      qty: num(l.quantity),
      price: num(l.unit_price),
      amount: num(l.total_price),
      staff: staff[str(l.staff_id)] || "",
      status: str(l.status) === VOID ? "VOID" : l.correction_of ? "CORRECTED" : "OK",
      notes: str(l.notes),
      method: str(l.payment_method) || "Cash",
    }));

  const counted = lines.filter((l) => l.status !== "VOID");

  const rawPays: any[] = await sql`
    SELECT * FROM ops_payments
    WHERE date >= ${r.from} AND date <= ${r.to} AND upper(status) <> ${VOID}
    ORDER BY date DESC, time DESC, id DESC
  `;
  const payments = rawPays
    .filter((p) => !staffFilter || str(p.staff_id) === staffFilter)
    .map((p) => ({
      date: dateStr(p.date),
      time: str(p.time).slice(0, 5),
      type: str(p.type).toUpperCase(),
      name: str(p.member_name),
      item: str(p.item) || str(p.type),
      amount: num(p.amount),
      method: str(p.method) || "—",
      staff: staff[str(p.staff_id)] || "",
    }));

  const categories = new Set<string>();
  Object.keys(inv).forEach((k) => categories.add(inv[k].category));
  const products = await listProducts(false, sql);
  const staffRows: any[] = await sql`SELECT id, name FROM ops_staff ORDER BY name`;

  return {
    range: r,
    sales: lines.slice(0, 1000),
    truncated: lines.length > 1000,
    payments: payments.slice(0, 500),
    paymentTotals: {
      cash: money(payments.filter((p) => isCash(p.method)).reduce((s, p) => s + p.amount, 0)),
      nonCash: money(payments.filter((p) => !isCash(p.method)).reduce((s, p) => s + p.amount, 0)),
    },
    totals: {
      units: counted.reduce((s, l) => s + l.qty, 0),
      amount: money(counted.reduce((s, l) => s + l.amount, 0)),
      lines: counted.length,
    },
    products: products.map((p) => ({ sku: p.sku, name: p.name, active: p.active, price: p.price, qty: p.qty })),
    staff: staffRows.map((s) => ({ id: str(s.id), name: str(s.name) })),
    categories: Array.from(categories).sort(),
  };
}

// Corrections never overwrite: the original line is marked VOID and a corrected line is added.
export async function editSale(user: OpsUser, req: any) {
  const reason = str(req.reason);
  if (!reason) throw new OpsError("Please give a reason for the correction.");
  const qty = Math.floor(Number(req.qty));
  if (!(qty >= 0) || str(req.qty) === "") {
    throw new OpsError("Enter the correct quantity (0 removes the sale).");
  }

  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const idNum = Number(req.id);
    if (!Number.isInteger(idNum)) throw new OpsError("Sale not found.");
    const saleRows: any[] = await t`SELECT * FROM ops_sales WHERE id = ${idNum} FOR UPDATE`;
    const line = saleRows[0];
    if (!line || !str(line.transaction_id)) throw new OpsError("Sale not found.");
    if (str(line.status) === VOID) throw new OpsError("This sale was already corrected. Edit the newer entry instead.");

    const oldRows: any[] = await t`SELECT * FROM ops_products WHERE sku = ${str(line.sku)} FOR UPDATE`;
    const oldP = oldRows[0] || null;
    const newSku = str(req.sku) || str(line.sku);
    const newRows: any[] =
      newSku === str(line.sku)
        ? oldP
          ? [oldP]
          : []
        : await t`SELECT * FROM ops_products WHERE sku = ${newSku} FOR UPDATE`;
    const newP = newRows[0];
    if (!newP) throw new OpsError("Please choose a product.");
    if (str(newP.sku) === str(line.sku) && qty === num(line.quantity)) throw new OpsError("Nothing was changed.");

    const oldQty = num(line.quantity);
    const sameProduct = oldP && str(oldP.sku) === str(newP.sku);
    const stockAfterReturn = num(newP.quantity) + (sameProduct ? oldQty : 0);
    if (qty > stockAfterReturn) {
      throw new OpsError(`Not enough stock. Only ${stockAfterReturn} ${str(newP.name)} available.`);
    }

    const txs: { sku: string; change: number; prev: number; next: number }[] = [];
    if (oldP) {
      const prev = num(oldP.quantity);
      const next = prev + oldQty;
      await t`UPDATE ops_products SET quantity = ${next} WHERE sku = ${oldP.sku}`;
      txs.push({ sku: str(oldP.sku), change: oldQty, prev, next });
    }
    if (qty > 0) {
      const prev = sameProduct ? num(oldP.quantity) + oldQty : num(newP.quantity);
      const next = prev - qty;
      await t`UPDATE ops_products SET quantity = ${next} WHERE sku = ${newP.sku}`;
      txs.push({ sku: str(newP.sku), change: -qty, prev, next });
    }
    for (const x of txs) {
      await t`
        INSERT INTO ops_inventory_transactions (id, sku, transaction_type, quantity, previous_stock,
          new_stock, reason, reference_id, created_at, user_name)
        VALUES (${id_("INVT")}, ${x.sku}, 'SALE_CORRECTION', ${x.change}, ${x.prev}, ${x.next},
          ${reason}, ${str(line.transaction_id)}, now(), ${user.name})
      `;
    }

    const oldName = str(line.product_name) || (oldP ? str(oldP.name) : str(line.sku));
    const price = str(newP.sku) === str(line.sku) ? num(line.unit_price) : num(newP.sale_price);
    const oldTotal = num(line.total_price);

    await t`
      UPDATE ops_sales
      SET status = ${VOID}, notes = ${`Corrected by ${user.name}: ${reason}`.slice(0, 500)}
      WHERE id = ${line.id}
    `;
    if (qty > 0) {
      await t`
        INSERT INTO ops_sales (transaction_id, date, member_id, sku, quantity, unit_price, total_price,
          staff_id, payment_method, notes, time, shift_id, status, product_name, correction_of)
        VALUES (${line.transaction_id}, ${line.date}, ${line.member_id}, ${newP.sku}, ${qty}, ${price},
          ${money(price * qty)}, ${line.staff_id}, ${line.payment_method}, ${"Correction: " + reason},
          ${line.time}, ${line.shift_id}, '', ${str(newP.name)}, ${line.id})
      `;
    }

    const summary = `Sale on ${dateStr(line.date)}: ${oldName} × ${oldQty} → ${
      qty > 0 ? `${str(newP.name)} × ${qty}` : "removed"
    }`;
    await audit(
      t,
      user,
      "SALE_EDITED",
      "Sale",
      str(line.transaction_id),
      summary,
      {
        before: { product: oldName, qty: oldQty, total: oldTotal },
        after: { product: str(newP.name), qty, total: money(price * qty) },
      },
      reason,
    );
    return { summary };
  });
}

export { allProducts };
