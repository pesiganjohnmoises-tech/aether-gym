import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import OpsShell from "@/components/ops/OpsShell";
import EndShiftForm from "@/components/ops/EndShiftForm";
import { Empty } from "@/components/ops/bits";
import { requireRole } from "@/lib/ops/auth";
import { openShiftFor } from "@/lib/ops/core";
import { shiftReview } from "@/lib/ops/shifts";
import { peso } from "@/lib/ops/ui";

export const instant = false;

export default async function EndShiftPage() {
  await connection();
  const user = await requireRole("owner", "attendant");
  const open = await openShiftFor(user);
  if (!open) redirect("/ops/desk");

  const review = await shiftReview(user);

  return (
    <OpsShell user={user} active="desk">
      <div className="ops-head">
        <div>
          <h1 className="ops-h1">End shift</h1>
          <p className="ops-sub">
            {review.staff} · {review.start.slice(11, 16)}–{review.end.slice(11, 16)} · check everything before you
            submit
          </p>
        </div>
        <Link href="/ops/desk" className="ops-btn ops-btn-sm">
          ← Back to shift
        </Link>
      </div>

      <div className="ops-card">
        <div className="ops-card-title">
          <h2>Shift summary</h2>
        </div>
        <div className="ops-kv">
          <span>Walk-ins</span>
          <b>
            {review.walkIns}
            {review.walkInSales ? ` · ${peso(review.walkInSales)}` : ""}
          </b>
        </div>
        <div className="ops-kv">
          <span>Product sales</span>
          <b>
            {review.itemsSold} items · {peso(review.productSales)}
          </b>
        </div>
        <div className="ops-kv">
          <span>Memberships (cash)</span>
          <b>{peso(review.membershipSales)}</b>
        </div>
        <div className="ops-kv">
          <span>Coaching (cash)</span>
          <b>{peso(review.coachingSales)}</b>
        </div>
        <div className="ops-kv">
          <span>Total cash sales</span>
          <b>{peso(review.totalSales)}</b>
        </div>
        <div className="ops-kv">
          <span>Cash expenses</span>
          <b>−{peso(review.cashExpenses)}</b>
        </div>
        <div className="ops-kv">
          <span>Non-cash sales</span>
          <b>{peso(review.nonCashSales)}</b>
        </div>
        <div className="ops-kv total">
          <span>Expected cash in drawer</span>
          <b>{peso(review.expectedCash)}</b>
        </div>

        {review.payments.length ? (
          <div className="ops-subsection">
            <p className="ops-label">Payments in this shift</p>
            <div className="ops-list">
              {review.payments.map((p, i) => (
                <div className="ops-item" key={i}>
                  <div className="ops-item-main">
                    <b>
                      {p.name || "—"} · {p.item}
                    </b>
                    <small>
                      {p.time} · {p.type} · {p.method}
                    </small>
                  </div>
                  <b>{peso(p.amount)}</b>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {review.byProduct.length ? (
          <div className="ops-subsection">
            <p className="ops-label">Products sold</p>
            <div className="ops-list">
              {review.byProduct.map((p) => (
                <div className="ops-item" key={p.name}>
                  <span>
                    {p.name} × {p.qty}
                  </span>
                  <b>{peso(p.amount)}</b>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {review.walkInPayments.length ? (
          <div className="ops-subsection">
            <p className="ops-label">Walk-in payments</p>
            <div className="ops-list">
              {review.walkInPayments.map((w, i) => (
                <div className="ops-item" key={i}>
                  <span>
                    {w.time} · {w.method}
                  </span>
                  <b>{peso(w.amount)}</b>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {review.expenses.length ? (
          <div className="ops-subsection">
            <p className="ops-label">Cash expenses</p>
            <div className="ops-list">
              {review.expenses.map((e, i) => (
                <div className="ops-item" key={i}>
                  <span>
                    {e.description} · {e.method}
                  </span>
                  <b>{peso(e.amount)}</b>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="ops-card mt-3">
        <div className="ops-card-title">
          <h2>Count the drawer</h2>
        </div>
        <EndShiftForm
          shiftId={review.id}
          expectedCash={review.expectedCash}
          returnTo={`/ops/desk?submitted=${encodeURIComponent(review.id)}`}
        />
        <p className="ops-note">
          Submitting locks this shift. Cash expenses are subtracted from expected cash; non-cash sales do not affect
          the drawer.
        </p>
      </div>
    </OpsShell>
  );
}
