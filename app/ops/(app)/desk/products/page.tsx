import { connection } from "next/server";
import { redirect } from "next/navigation";
import OpsShell from "@/components/ops/OpsShell";
import DeskNav from "@/components/ops/DeskNav";
import ProductSale from "@/components/ops/ProductSale";
import { requireRole } from "@/lib/ops/auth";
import { openShiftFor } from "@/lib/ops/core";
import { getDeskData } from "@/lib/ops/shifts";
import { peso } from "@/lib/ops/ui";

export const instant = false;

export default async function ProductsPage() {
  await connection();
  const user = await requireRole("owner", "attendant");
  const open = await openShiftFor(user);
  if (!open) redirect("/ops/desk");

  const data = await getDeskData(user);

  return (
    <OpsShell user={user} active="desk">
      <div className="ops-desk ops-desk-products">
        <div className="ops-head">
          <div>
            <h1 className="ops-h1">Products</h1>
            <p className="ops-sub">Shift started {data.shift.start} · tap products to add them</p>
          </div>
        </div>

        <ProductSale products={data.products} />

        {data.shift.byProduct.length ? (
          <div className="ops-card mt-3">
            <div className="ops-card-title">
              <h2>Sold this shift</h2>
            </div>
            <div className="ops-list">
              {data.shift.byProduct.map((p) => (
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

        <DeskNav active="products" />
      </div>
    </OpsShell>
  );
}
