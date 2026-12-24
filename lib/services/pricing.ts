import { Prisma } from "@prisma/client";
import type { CartWithItems } from "./cart";
import { prisma } from "@/lib/prisma";

type Tx = Prisma.TransactionClient | typeof prisma;
export type Line = { productId: string; categoryId: string; name: string; sku: string; unitPrice: number; taxRate: number; quantity: number; stock: number; rx: boolean; active: boolean };
export type Totals = {
  lines: Line[]; subtotal: number; discount: number; shipping: number; tax: number; grandTotal: number;
  couponCode: string | null; couponError: string | null; couponId: string | null; shippingMethodId: string | null; freeShippingGap: number | null;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

export function linesFromCart(cart: CartWithItems): Line[] {
  return cart.items.map((i) => {
    const p = i.product, reg = Number(p.regularPrice), sale = p.salePrice != null ? Number(p.salePrice) : null;
    return { productId: p.id, categoryId: p.categoryId, name: p.name, sku: p.sku, unitPrice: sale != null && sale < reg ? sale : reg,
      taxRate: Number(p.taxRate?.isActive ? p.taxRate.rate : 0), quantity: i.quantity, stock: p.inventory?.quantity ?? 0,
      rx: p.prescriptionRequired, active: p.status === "ACTIVE" && !p.deletedAt };
  });
}

/** Single source of truth for money. Used by the cart page AND by order creation (re-run inside the transaction). */
export type Dest = { province?: string; city?: string };
const lc = (v: unknown) => String(v).trim().toLowerCase();
/** City match beats province match beats the default zone (a zone with no regions). Cheapest wins within a tier. */
export function pickMethod<T extends { charge: unknown; zone: { provinces: unknown; cities: unknown } }>(methods: T[], dest?: Dest): T | null {
  const arr = (v: unknown) => (Array.isArray(v) ? (v as unknown[]).map(lc) : []);
  const tier = (m: T) => { const c = arr(m.zone.cities), p = arr(m.zone.provinces); if (dest?.city && c.includes(lc(dest.city))) return 0; if (dest?.province && p.includes(lc(dest.province)) && !c.length) return 1; if (!c.length && !p.length) return 2; return 9; };
  const ok = methods.filter((m) => tier(m) < 9).sort((a, b) => tier(a) - tier(b) || Number(a.charge) - Number(b.charge));
  return ok[0] ?? null;
}
export async function computeTotals(lines: Line[], couponCode: string | null, userId: string | null, db: Tx = prisma, dest?: Dest): Promise<Totals> {
  const subtotal = r2(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0));
  let discount = 0, couponError: string | null = null, couponId: string | null = null, freeShipCoupon = false, applied: string | null = null;

  if (couponCode) {
    const c = await db.coupon.findFirst({ where: { code: couponCode.trim().toUpperCase(), deletedAt: null } });
    const now = new Date();
    const ids = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);
    const fail = (m: string) => { couponError = m; };
    if (!c || !c.isActive) fail("This coupon is not valid.");
    else if ((c.startsAt && c.startsAt > now) || (c.expiresAt && c.expiresAt < now)) fail("This coupon is not active right now.");
    else if (c.usageLimit != null && c.usedCount >= c.usageLimit) fail("This coupon has reached its usage limit.");
    else if (c.minOrderAmount && subtotal < Number(c.minOrderAmount)) fail(`Spend at least Rs. ${Number(c.minOrderAmount).toLocaleString()} to use this coupon.`);
    else if (c.usagePerCustomer != null && (!userId || (await db.couponUsage.count({ where: { couponId: c.id, userId } })) >= c.usagePerCustomer)) fail(userId ? "You have already used this coupon the maximum number of times." : "Log in to use this coupon.");
    else {
      const cats = ids(c.categoryIds), prods = ids(c.productIds), excl = ids(c.excludedProductIds);
      const eligible = lines.filter((l) => !excl.includes(l.productId) && (!cats.length || cats.includes(l.categoryId)) && (!prods.length || prods.includes(l.productId)));
      const base = eligible.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
      if (c.type !== "FREE_SHIPPING" && base <= 0) fail("This coupon doesn't apply to the items in your cart.");
      else {
        if (c.type === "PERCENTAGE") discount = base * Number(c.value) / 100;
        else if (c.type === "FIXED") discount = Math.min(Number(c.value), base);
        else freeShipCoupon = true;
        if (c.maxDiscount) discount = Math.min(discount, Number(c.maxDiscount));
        discount = r2(Math.min(discount, subtotal)); couponId = c.id; applied = c.code;
      }
    }
  }

  // Shipping: best-matching zone for the destination, then its cheapest active method.
  const method = pickMethod(await db.shippingMethod.findMany({ where: { isActive: true, zone: { isActive: true } }, include: { zone: true } }), dest);
  let shipping = method ? Number(method.charge) : 0;
  const afterDiscount = subtotal - discount;
  let gap: number | null = null;
  if (method?.freeThreshold) { if (afterDiscount >= Number(method.freeThreshold)) shipping = 0; else gap = r2(Number(method.freeThreshold) - afterDiscount); }
  if (freeShipCoupon) shipping = 0;
  if (!lines.length) shipping = 0;

  // Tax on the discounted line value, pro-rated.
  const tax = r2(lines.reduce((s, l) => { const share = subtotal ? (l.unitPrice * l.quantity) / subtotal : 0; return s + (l.unitPrice * l.quantity - discount * share) * l.taxRate / 100; }, 0));
  return { lines, subtotal, discount, shipping: r2(shipping), tax, grandTotal: r2(subtotal - discount + shipping + tax),
    couponCode: applied, couponError, couponId, shippingMethodId: method?.id ?? null, freeShippingGap: gap };
}
