import { OpsError } from "./errors";
import type { Db } from "./db";
import { opsDb } from "./db";
import {
  audit,
  getConfig,
  PAYMENT_METHODS,
  shiftIdFor,
  STAFF_EXPENSE_METHODS,
  staffExpenseCategories,
  VOID,
} from "./core";
import { dateStr, formatManilaDateTime, id_, money, num, rangeFor, str, todayManila, validDate } from "./dates";
import type { OpsUser } from "./types";

export function expenseView(e: any) {
  return {
    categoryId: str(e.category_id),
    id: str(e.id),
    date: dateStr(e.date),
    category: str(e.category),
    description: str(e.description),
    amount: num(e.amount),
    method: str(e.payment_method),
    notes: str(e.notes),
    status: str(e.status) || "ACTIVE",
    createdBy: str(e.created_by),
    updatedBy: str(e.updated_by),
    updatedAt: formatManilaDateTime(e.updated_at),
  };
}

export async function listExpenses(req: any, sql: Db = opsDb()) {
  const r = rangeFor(str(req.period) || "month", req.from, req.to);
  const rows: any[] = await sql`
    SELECT * FROM ops_expenses WHERE date >= ${r.from} AND date <= ${r.to}
    ORDER BY date DESC, created_at DESC, id DESC
  `;
  const category = str(req.category);
  const showVoid = !!req.showVoid;
  const list = rows
    .filter((e) => str(e.id))
    .map(expenseView)
    .filter((e) => !category || e.category === category)
    .filter((e) => showVoid || e.status !== VOID);

  const counted = list.filter((e) => e.status !== VOID);
  const byCategory: Record<string, number> = {};
  counted.forEach((e) => {
    byCategory[e.category] = money((byCategory[e.category] || 0) + e.amount);
  });

  const cfg = await getConfig(sql);
  const staffCats = await staffExpenseCategories(sql);
  const knownRows: any[] = await sql`SELECT DISTINCT category FROM ops_expenses WHERE category <> ''`;
  const categories = Array.from(
    new Set([
      ...cfg.categories,
      ...staffCats.map((c) => c.name),
      ...knownRows.map((e) => str(e.category)).filter(Boolean),
    ]),
  );

  return {
    range: r,
    expenses: list,
    total: money(counted.reduce((s, e) => s + e.amount, 0)),
    byCategory: Object.keys(byCategory)
      .map((k) => ({ category: k, amount: byCategory[k] }))
      .sort((a, b) => b.amount - a.amount),
    categories,
    paymentMethods: PAYMENT_METHODS,
  };
}

export async function saveExpense(user: OpsUser, req: any) {
  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const id = str(req.id);
    let existing: any = null;
    if (id) {
      const rows: any[] = await t`SELECT * FROM ops_expenses WHERE id = ${id} FOR UPDATE`;
      existing = rows[0] || null;
      if (!existing) throw new OpsError("Expense not found.");
    }
    const reason = str(req.reason);

    if (existing && req.void) {
      if (!reason) throw new OpsError("Please give a reason for voiding this expense.");
      if (str(existing.status) === VOID) throw new OpsError("This expense is already void.");
      await t`
        UPDATE ops_expenses SET status = ${VOID}, updated_by = ${user.name}, updated_at = now()
        WHERE id = ${existing.id}
      `;
      await audit(
        t,
        user,
        "EXPENSE_VOIDED",
        "Expense",
        String(existing.id),
        `Voided expense ${str(existing.description)} ₱${num(existing.amount)}`,
        null,
        reason,
      );
      return { id: String(existing.id) };
    }

    const date = str(req.date);
    const category = str(req.category);
    const description = str(req.description);
    const amount = Number(req.amount);
    const method = str(req.method) || "Cash";
    if (!validDate(date)) throw new OpsError("Please enter a valid date.");

    const cfg = await getConfig(t);
    const staffCats = await staffExpenseCategories(t);
    const staffCategory = staffCats.find((c) => c.name === category && c.active);
    if (
      cfg.categories.indexOf(category) === -1 &&
      !staffCategory &&
      !(existing && str(existing.category) === category)
    ) {
      throw new OpsError("Please choose a category.");
    }
    if (!description) throw new OpsError("Please describe the expense.");
    if (str(req.amount) === "" || !Number.isFinite(amount) || amount < 0 || amount > 100000000) {
      throw new OpsError("Amount must be a number of 0 or more.");
    }
    if (!PAYMENT_METHODS.includes(method)) throw new OpsError("Please choose a payment method.");

    const categoryId =
      existing && str(existing.category) === category
        ? str(existing.category_id) || (staffCategory ? staffCategory.id : "")
        : staffCategory
          ? staffCategory.id
          : "";
    const fields = {
      date,
      category,
      description,
      amount: money(amount),
      payment_method: method,
      notes: str(req.notes),
      category_id: categoryId,
    };

    if (!existing) {
      const newId = id_("EXP");
      await t`
        INSERT INTO ops_expenses (id, date, category, description, amount, payment_method, notes, status,
          created_by, created_at, shift_id, category_id)
        VALUES (${newId}, ${fields.date}, ${fields.category}, ${fields.description}, ${fields.amount},
          ${fields.payment_method}, ${fields.notes}, 'ACTIVE', ${user.name}, now(), '', ${fields.category_id})
      `;
      await audit(
        t,
        user,
        "EXPENSE_ADDED",
        "Expense",
        newId,
        `Added expense ${description} ₱${fields.amount} (${category})`,
      );
      return { id: newId };
    }

    if (!reason) throw new OpsError("Please give a reason for the change.");
    if (str(existing.status) === VOID) throw new OpsError("Void expenses cannot be edited.");
    const before = expenseView(existing);
    const labels: Record<string, string> = {
      date: "date",
      category: "category",
      description: "description",
      amount: "amount",
      payment_method: "method",
      notes: "notes",
      category_id: "category link",
    };
    const pairs: [string, unknown, unknown][] = [
      ["date", before.date, fields.date],
      ["category", before.category, fields.category],
      ["description", before.description, fields.description],
      ["amount", before.amount, fields.amount],
      ["payment_method", before.method, fields.payment_method],
      ["notes", before.notes, fields.notes],
      ["category_id", before.categoryId, fields.category_id],
    ];
    const changes = pairs
      .filter(([, oldV, newV]) => String(oldV ?? "") !== String(newV ?? ""))
      .map(([k, oldV, newV]) => `${labels[k]} ${oldV || "—"} → ${newV}`);
    if (!changes.length) throw new OpsError("Nothing was changed.");

    await t`
      UPDATE ops_expenses
      SET date = ${fields.date}, category = ${fields.category}, description = ${fields.description},
          amount = ${fields.amount}, payment_method = ${fields.payment_method}, notes = ${fields.notes},
          category_id = ${fields.category_id}, updated_by = ${user.name}, updated_at = now()
      WHERE id = ${existing.id}
    `;
    await audit(
      t,
      user,
      "EXPENSE_EDITED",
      "Expense",
      String(existing.id),
      `Expense ${before.description}: ${changes.join(", ")}`,
      { before },
      reason,
    );
    return { id: String(existing.id) };
  });
}

export async function staffCategoryExpenses(req: any) {
  const category = (await staffExpenseCategories()).find((c) => c.id === str(req.id));
  if (!category) throw new OpsError("Category not found.");
  const data = await listExpenses({ period: "all", showVoid: true });
  const expenses = data.expenses.filter(
    (e) => e.categoryId === category.id || (!e.categoryId && e.category === category.name),
  );
  return {
    category,
    data: {
      ...data,
      expenses,
      total: money(expenses.filter((e) => e.status !== VOID).reduce((s, e) => s + e.amount, 0)),
    },
  };
}

export async function saveStaffExpenseCategory(user: OpsUser, req: any) {
  const name = str(req.name).replace(/\s+/g, " ");
  const categories = await staffExpenseCategories();
  const existing = req.id ? categories.find((c) => c.id === str(req.id)) : null;
  const categoryId = str(req.id) || id_("ECAT");
  if (str(req.id) && !existing) throw new OpsError("Category not found.");
  if (!name || name.length > 80) throw new OpsError("Enter a category name of 1 to 80 characters.");
  if (categories.some((c) => c.id !== str(req.id) && c.name.toLowerCase() === name.toLowerCase())) {
    throw new OpsError("That category name already exists, including inactive categories.");
  }
  if (typeof req.active !== "boolean") throw new OpsError("Please choose a category status.");

  const sql = opsDb();
  return sql.begin(async (tx) => {
    const t = tx as unknown as Db;
    const [countRow] = await t`SELECT count(*)::int AS n FROM ops_staff_expense_categories`;
    if (!countRow.n) {
      for (const c of categories) {
        await t`
          INSERT INTO ops_staff_expense_categories (id, name, active, created_at)
          VALUES (${c.id}, ${c.name}, ${c.active}, now())
          ON CONFLICT (id) DO NOTHING
        `;
      }
    }
    if (existing) {
      // Link legacy expenses before renaming so their original labels remain intact.
      await t`
        UPDATE ops_expenses SET category_id = ${existing.id}
        WHERE (category_id IS NULL OR category_id = '') AND category = ${existing.name}
      `;
      await t`
        UPDATE ops_staff_expense_categories
        SET name = ${name}, active = ${req.active}, updated_at = now()
        WHERE id = ${existing.id}
      `;
    } else {
      await t`
        INSERT INTO ops_staff_expense_categories (id, name, active, created_at, updated_at)
        VALUES (${categoryId}, ${name}, ${req.active}, now(), now())
      `;
    }
    await audit(
      t,
      user,
      "STAFF_EXPENSE_CATEGORY_SAVED",
      "StaffExpenseCategory",
      categoryId,
      `${name}${req.active ? " (active)" : " (inactive)"}`,
    );
    return { id: categoryId, categories: await staffExpenseCategories(t) };
  });
}

export async function staffExpense(user: OpsUser, req: any) {
  const shiftId = await shiftIdFor(opsDb(), user);
  const description = str(req.description);
  const amount = Number(req.amount);
  const method = str(req.method) || "Cash";
  if (!description) throw new OpsError("What was it for? e.g. Tissue, alcohol");
  if (str(req.amount) === "" || !Number.isFinite(amount) || !(amount > 0) || amount > 100000) {
    throw new OpsError("Please enter the amount.");
  }
  if (!STAFF_EXPENSE_METHODS.includes(method)) throw new OpsError("Please choose how it was paid.");

  const category = (await staffExpenseCategories()).find((c) => c.id === str(req.categoryId) && c.active);
  if (!category) {
    throw new OpsError("Please choose an active expense category. Reopen the expense form to refresh the list.");
  }
  const id = id_("EXP");
  const sql = opsDb();
  await sql`
    INSERT INTO ops_expenses (id, date, category, category_id, description, amount, payment_method, notes,
      status, created_by, created_at, shift_id)
    VALUES (${id}, ${todayManila()}, ${category.name}, ${category.id}, ${description}, ${money(amount)},
      ${method}, ${str(req.notes)}, 'ACTIVE', ${user.name}, now(), ${shiftId})
  `;
  await audit(
    sql,
    user,
    "STAFF_EXPENSE",
    "Expense",
    id,
    `${user.name} recorded expense ${description} ₱${money(amount)} (${method})`,
  );
  return { expense: { description, amount: money(amount), method } };
}
