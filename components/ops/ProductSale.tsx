"use client";

import { useActionState, useEffect, useState } from "react";
import { sellDeskAction } from "@/lib/ops/actions";
import { changeCart, cartCount, cartTotal, type Cart } from "@/lib/ops/cart";
import type { ProductView } from "@/lib/ops/types";
import { peso } from "@/lib/ops/ui";
import { Empty, Pill, stockTone } from "@/components/ops/bits";

export default function ProductSale({ products }: { products: ProductView[] }) {
  const [cart, setCart] = useState<Cart>({});
  const [state, formAction, pending] = useActionState(sellDeskAction, null);

  useEffect(() => {
    if (state?.ok) setCart({});
  }, [state]);

  const total = cartTotal(cart, products);
  const count = cartCount(cart);

  return (
    <form action={formAction}>
      {state ? (
        <p
          className={`ops-notice ${state.ok ? "ops-notice-ok" : "ops-notice-err"}`}
          role={state.ok ? "status" : "alert"}
        >
          {state.message}
        </p>
      ) : null}

      {products.length ? (
        <div className="desk-product-list">
          {products.map((p) => {
            const qty = cart[p.sku] ?? 0;
            return (
              <div className="desk-product-row" key={p.sku}>
                <div className="desk-product-main">
                  <b>
                    {p.name} <Pill tone={stockTone(p.status)}>{p.status}</Pill>
                  </b>
                  <small>
                    {peso(p.price)} · {p.qty} in stock
                  </small>
                </div>
                <div className="desk-stepper">
                  <button
                    type="button"
                    className="desk-step-btn"
                    aria-label={`Remove one ${p.name}`}
                    disabled={qty <= 0}
                    onClick={() => setCart((c) => changeCart(c, p.sku, -1, p.qty))}
                  >
                    −
                  </button>
                  <span className="desk-step-qty" aria-label={`${p.name} quantity`}>
                    {qty}
                  </span>
                  <button
                    type="button"
                    className="desk-step-btn"
                    aria-label={`Add one ${p.name}`}
                    disabled={p.qty <= 0 || qty >= p.qty}
                    onClick={() => setCart((c) => changeCart(c, p.sku, 1, p.qty))}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Empty>No active products. Ask the owner to add products.</Empty>
      )}

      {Object.entries(cart).map(([sku, qty]) =>
        qty > 0 ? <input key={sku} type="hidden" name={`qty_${sku}`} value={qty} /> : null,
      )}

      <div className="desk-checkout">
        <div>
          <b className="desk-total">{peso(total)}</b>
          <span className="ops-muted" style={{ display: "block", fontSize: 11 }}>
            {count} {count === 1 ? "item" : "items"}
          </span>
        </div>
        <fieldset className="desk-choice desk-choice-compact" aria-label="Payment method">
          <label>
            <input type="radio" name="method" value="Cash" defaultChecked />
            Cash
          </label>
          <label>
            <input type="radio" name="method" value="GCash" />
            GCash
          </label>
        </fieldset>
        <button type="submit" className="ops-btn ops-btn-primary" disabled={pending || count === 0}>
          {pending ? "Charging…" : "Charge"}
        </button>
      </div>
    </form>
  );
}
