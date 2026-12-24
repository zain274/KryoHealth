import assert from "node:assert/strict";
import { computeTotals, pickMethod, type Line } from "../lib/services/pricing";

const line = (o: Partial<Line> = {}): Line => ({ productId: "p1", categoryId: "c1", name: "X", sku: "S", unitPrice: 1000, taxRate: 0, quantity: 2, stock: 10, rx: false, active: true, ...o });
const db = (coupon: Record<string, unknown> | null, used = 0, method: Record<string, unknown> | null = { id: "m1", charge: 200, freeThreshold: 3000 }) => ({
  coupon: { findFirst: async () => coupon }, couponUsage: { count: async () => used }, shippingMethod: { findMany: async () => (method ? [{ ...method, zone: { provinces: null, cities: null } }] : []) },
}) as never;
const base = { id: "c", code: "SAVE10", isActive: true, type: "PERCENTAGE", value: 10, minOrderAmount: null, maxDiscount: null, startsAt: null, expiresAt: null, usageLimit: null, usedCount: 0, usagePerCustomer: null, categoryIds: null, productIds: null, excludedProductIds: null };

(async () => {
  let t = await computeTotals([line()], null, "u", db(null));
  assert.equal(t.subtotal, 2000); assert.equal(t.shipping, 200); assert.equal(t.grandTotal, 2200); assert.equal(t.freeShippingGap, 1000);
  t = await computeTotals([line({ quantity: 3 })], null, "u", db(null)); assert.equal(t.shipping, 0, "free over threshold");
  t = await computeTotals([line()], "save10", "u", db(base)); assert.equal(t.discount, 200); assert.equal(t.couponCode, "SAVE10"); assert.equal(t.grandTotal, 2000);
  t = await computeTotals([line()], "x", "u", db({ ...base, maxDiscount: 50 })); assert.equal(t.discount, 50);
  t = await computeTotals([line()], "x", "u", db({ ...base, type: "FIXED", value: 99999 })); assert.equal(t.discount, 2000, "fixed capped at subtotal");
  t = await computeTotals([line()], "x", "u", db({ ...base, expiresAt: new Date(Date.now() - 1000) })); assert.ok(t.couponError && t.discount === 0);
  t = await computeTotals([line()], "x", "u", db({ ...base, usageLimit: 5, usedCount: 5 })); assert.ok(t.couponError);
  t = await computeTotals([line()], "x", "u", db({ ...base, minOrderAmount: 5000 })); assert.ok(t.couponError);
  t = await computeTotals([line()], "x", "u", db({ ...base, usagePerCustomer: 1 }, 1)); assert.ok(t.couponError);
  t = await computeTotals([line()], "x", null, db({ ...base, usagePerCustomer: 1 })); assert.ok(t.couponError, "guest blocked from per-customer coupon");
  t = await computeTotals([line()], "x", "u", db({ ...base, excludedProductIds: ["p1"] })); assert.ok(t.couponError, "excluded product");
  t = await computeTotals([line(), line({ productId: "p2", categoryId: "c2" })], "x", "u", db({ ...base, categoryIds: ["c2"] })); assert.equal(t.discount, 200, "only eligible category discounted");
  t = await computeTotals([line()], "x", "u", db({ ...base, type: "FREE_SHIPPING" })); assert.equal(t.shipping, 0); assert.equal(t.discount, 0);
  t = await computeTotals([line({ taxRate: 10 })], null, "u", db(null, 0, null)); assert.equal(t.tax, 200); assert.equal(t.shipping, 0, "no shipping method configured");
  t = await computeTotals([line({ taxRate: 10 })], "x", "u", db(base)); assert.equal(t.tax, 180, "tax on discounted value");
  const M = (id: string, charge: number, provinces: string[] | null, cities: string[] | null) => ({ id, charge, zone: { provinces, cities } });
  const ms = [M("def", 300, null, null), M("sindh", 200, ["Sindh"], null), M("khi", 100, null, ["Karachi"])];
  assert.equal(pickMethod(ms, { province: "sindh", city: "Karachi" })?.id, "khi", "city beats province");
  assert.equal(pickMethod(ms, { province: "Sindh", city: "Hyderabad" })?.id, "sindh", "province beats default");
  assert.equal(pickMethod(ms, { province: "Punjab", city: "Lahore" })?.id, "def", "falls back to default zone");
  assert.equal(pickMethod([M("a", 1, ["Sindh"], null)], { province: "Punjab" }), null, "no zone covers it");
  assert.equal(pickMethod([M("a", 500, null, null), M("b", 150, null, null)], {})?.id, "b", "cheapest within tier");
  console.log("ALL PRICING TESTS PASSED");
})().catch((e) => { console.error(e); process.exit(1); });
