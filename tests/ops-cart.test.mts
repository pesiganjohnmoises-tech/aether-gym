import test from "node:test";
import assert from "node:assert/strict";
import { changeCart, cartCount, cartLines, cartTotal, type Cart } from "../lib/ops/cart.ts";
import type { ProductView } from "../lib/ops/types.ts";

const product = (over: Partial<ProductView>): ProductView => ({
  sku: "SHAKE",
  name: "Protein Shake",
  category: "Shakes",
  qty: 3,
  price: 120,
  threshold: 1,
  active: true,
  status: "GOOD",
  lastRestock: "",
  ...over,
});
const products: ProductView[] = [
  product({}),
  product({ sku: "WATER", name: "Water", qty: 0, price: 20, status: "OUT" }),
  product({ sku: "COFFEE", name: "Coffee", qty: 5, price: 12.5 }),
];

test("changeCart adds, clamps to stock, decrements, and drops zero lines", () => {
  let cart: Cart = {};
  cart = changeCart(cart, "SHAKE", 1, 3);
  assert.deepEqual(cart, { SHAKE: 1 });
  cart = changeCart(cart, "SHAKE", 1, 3);
  cart = changeCart(cart, "SHAKE", 1, 3);
  cart = changeCart(cart, "SHAKE", 1, 3);
  assert.equal(cart.SHAKE, 3);
  cart = changeCart(cart, "SHAKE", -1, 3);
  assert.equal(cart.SHAKE, 2);
  cart = changeCart(cart, "SHAKE", -2, 3);
  assert.deepEqual(cart, {});
  cart = changeCart(cart, "SHAKE", -1, 3);
  assert.deepEqual(cart, {});
});

test("zero-stock products never enter the cart", () => {
  assert.deepEqual(changeCart({}, "WATER", 1, 0), {});
  assert.deepEqual(changeCart({ WATER: 1 }, "WATER", 1, 0), {});
});

test("cartLines and cartTotal use product order and ignore unknown SKUs", () => {
  const cart: Cart = { COFFEE: 2, GONE: 4, SHAKE: 1 };
  const lines = cartLines(cart, products);
  assert.deepEqual(lines, [
    { sku: "SHAKE", name: "Protein Shake", qty: 1, price: 120, total: 120 },
    { sku: "COFFEE", name: "Coffee", qty: 2, price: 12.5, total: 25 },
  ]);
  assert.equal(cartTotal(cart, products), 145);
  assert.equal(cartCount(cart), 7);
});
