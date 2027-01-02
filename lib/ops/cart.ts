import type { ProductView } from "./types";

export type Cart = Record<string, number>;

export type CartLine = {
  sku: string;
  name: string;
  qty: number;
  price: number;
  total: number;
};

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function changeCart(cart: Cart, sku: string, delta: number, stock: number): Cart {
  if (!sku) return cart;
  const current = Number(cart[sku]) > 0 ? Number(cart[sku]) : 0;
  const next = stock > 0 ? Math.max(0, Math.min(stock, current + delta)) : 0;
  if (next <= 0) {
    if (!(sku in cart)) return cart;
    const copy = { ...cart };
    delete copy[sku];
    return copy;
  }
  if (next === current) return cart;
  return { ...cart, [sku]: next };
}

export function cartLines(cart: Cart, products: ProductView[]): CartLine[] {
  const lines: CartLine[] = [];
  for (const product of products) {
    const qty = Number(cart[product.sku]) || 0;
    if (!(qty > 0)) continue;
    lines.push({
      sku: product.sku,
      name: product.name,
      qty,
      price: product.price,
      total: roundMoney(qty * product.price),
    });
  }
  return lines;
}

export function cartTotal(cart: Cart, products: ProductView[]): number {
  return roundMoney(cartLines(cart, products).reduce((sum, line) => sum + line.total, 0));
}

export function cartCount(cart: Cart): number {
  return Object.values(cart).reduce((sum, qty) => sum + (Number(qty) > 0 ? Number(qty) : 0), 0);
}
