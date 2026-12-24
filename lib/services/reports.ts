import { prisma } from "@/lib/prisma";
import { getStockLevels } from "./inventory";
export type Report = { title: string; columns: string[]; rows: (string | number)[][] };
export const REPORTS: Record<string, string> = { sales: "Sales report", "daily-revenue": "Daily revenue", "monthly-revenue": "Monthly revenue", "annual-revenue": "Annual revenue", orders: "Order report", products: "Product report", inventory: "Inventory report", customers: "Customer report", coupons: "Coupon report", payments: "Payment report" };
const LIMIT = 5000, r2 = (n: number) => Math.round(n * 100) / 100;
type Range = { start: Date; end: Date; tz: string };
const dayKey = (d: Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d);
const live = { notIn: ["CANCELLED", "REFUNDED"] as ("CANCELLED" | "REFUNDED")[] };

function bucketRevenue(rows: { at: Date; net: number }[], tz: string, cut: number, title: string, label: string): Report {
  const m = new Map<string, { n: number; v: number }>(); for (const r of rows) { const k = dayKey(r.at, tz).slice(0, cut); const c = m.get(k) ?? { n: 0, v: 0 }; c.n++; c.v += r.net; m.set(k, c); }
  return { title, columns: [label, "Payments", "Net revenue (Rs.)"], rows: [...m].sort(([a], [b]) => a.localeCompare(b)).map(([k, c]) => [k, c.n, r2(c.v)]) };
}

export async function buildReport(type: string, { start, end, tz }: Range): Promise<Report | null> {
  const when = { gte: start, lte: end };
  switch (type) {
    case "sales": {
      const o = await prisma.order.findMany({ where: { createdAt: when, status: live }, take: LIMIT, select: { createdAt: true, subtotal: true, discountTotal: true, shippingTotal: true, taxTotal: true, grandTotal: true } });
      const m = new Map<string, number[]>(); for (const x of o) { const k = dayKey(x.createdAt, tz); const c = m.get(k) ?? [0, 0, 0, 0, 0, 0]; c[0]++; c[1] += +x.subtotal; c[2] += +x.discountTotal; c[3] += +x.shippingTotal; c[4] += +x.taxTotal; c[5] += +x.grandTotal; m.set(k, c); }
      return { title: REPORTS.sales, columns: ["Date", "Orders", "Subtotal", "Discount", "Shipping", "Tax", "Total"], rows: [...m].sort(([a], [b]) => a.localeCompare(b)).map(([k, c]) => [k, c[0], ...c.slice(1).map(r2)]) };
    }
    case "daily-revenue": case "monthly-revenue": case "annual-revenue": {
      const p = await prisma.payment.findMany({ where: { status: "PAID", ...(type === "annual-revenue" ? {} : { paidAt: when }) }, take: LIMIT * 4, select: { paidAt: true, createdAt: true, amount: true, refundedAmount: true } });
      const rows = p.map((x) => ({ at: x.paidAt ?? x.createdAt, net: +x.amount - +x.refundedAmount }));
      return type === "daily-revenue" ? bucketRevenue(rows, tz, 10, REPORTS[type], "Date") : type === "monthly-revenue" ? bucketRevenue(rows, tz, 7, REPORTS[type], "Month") : bucketRevenue(rows, tz, 4, REPORTS[type], "Year");
    }
    case "orders": {
      const o = await prisma.order.findMany({ where: { createdAt: when }, orderBy: { createdAt: "desc" }, take: LIMIT, include: { payments: { take: 1 } } });
      return { title: REPORTS.orders, columns: ["Order", "Date", "Customer", "Status", "Payment", "Total (Rs.)"], rows: o.map((x) => [x.orderNumber, dayKey(x.createdAt, tz), `${x.firstName} ${x.lastName}`, x.status, `${x.payments[0]?.method ?? ""} ${x.payments[0]?.status ?? ""}`.trim(), r2(+x.grandTotal)]) };
    }
    case "products": {
      const g = await prisma.orderItem.groupBy({ by: ["productId", "name", "sku"], where: { order: { createdAt: when, status: live } }, _sum: { quantity: true, lineTotal: true }, orderBy: { _sum: { quantity: "desc" } }, take: LIMIT });
      return { title: REPORTS.products, columns: ["Product", "SKU", "Units sold", "Revenue (Rs.)"], rows: g.map((x) => [x.name, x.sku, x._sum.quantity ?? 0, r2(+(x._sum.lineTotal ?? 0))]) };
    }
    case "inventory": {
      const s = await getStockLevels();
      return { title: REPORTS.inventory, columns: ["Product", "SKU", "Category", "In stock", "Alert at", "Status", "Cost (Rs.)", "Stock value (Rs.)", "Expiry"], rows: s.sort((a, b) => a.quantity - b.quantity).slice(0, LIMIT).map((x) => [x.product.name, x.product.sku, x.product.category.name, x.quantity, x.minStockAlert, x.level, r2(+(x.product.costPrice ?? 0)), r2(x.quantity * +(x.product.costPrice ?? 0)), x.product.expiryDate ? dayKey(x.product.expiryDate, tz) : ""]) };
    }
    case "customers": {
      const g = await prisma.order.groupBy({ by: ["userId"], where: { createdAt: when, status: live, userId: { not: null } }, _count: { _all: true }, _sum: { grandTotal: true }, orderBy: { _sum: { grandTotal: "desc" } }, take: LIMIT });
      const users = await prisma.user.findMany({ where: { id: { in: g.map((x) => x.userId!) } }, select: { id: true, name: true, email: true } });
      return { title: REPORTS.customers, columns: ["Customer", "Email", "Orders", "Spent (Rs.)"], rows: g.map((x) => { const u = users.find((y) => y.id === x.userId); return [u?.name ?? "—", u?.email ?? "—", x._count._all, r2(+(x._sum.grandTotal ?? 0))]; }) };
    }
    case "coupons": {
      const [cs, us] = await Promise.all([prisma.coupon.findMany({ where: { deletedAt: null }, orderBy: { code: "asc" } }), prisma.couponUsage.groupBy({ by: ["couponId"], where: { createdAt: when }, _count: { _all: true }, _sum: { discount: true } })]);
      return { title: REPORTS.coupons, columns: ["Code", "Type", "Value", "Uses in period", "Discount given (Rs.)", "Total uses", "Active"], rows: cs.map((c) => { const u = us.find((x) => x.couponId === c.id); return [c.code, c.type, r2(+c.value), u?._count._all ?? 0, r2(+(u?._sum.discount ?? 0)), c.usedCount, c.isActive ? "yes" : "no"]; }) };
    }
    case "payments": {
      const p = await prisma.payment.findMany({ where: { createdAt: when }, orderBy: { createdAt: "desc" }, take: LIMIT, include: { order: { select: { orderNumber: true } } } });
      return { title: REPORTS.payments, columns: ["Order", "Date", "Method", "Status", "Amount (Rs.)", "Refunded (Rs.)", "Transaction"], rows: p.map((x) => [x.order.orderNumber, dayKey(x.createdAt, tz), x.method, x.status, r2(+x.amount), r2(+x.refundedAmount), x.transactionId ?? ""]) };
    }
    default: return null;
  }
}
