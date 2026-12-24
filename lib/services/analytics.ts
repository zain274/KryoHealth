import { prisma } from "@/lib/prisma";
import { getStockLevels } from "./inventory";

export const DEFAULT_TZ = "Asia/Karachi";
const keyIn = (d: Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d); // YYYY-MM-DD in the store timezone
export function tzOffset(tz: string, d: Date) {
  const o = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(d).map((p) => [p.type, p.value]));
  return Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour, +o.minute, +o.second) - Math.floor(d.getTime() / 1000) * 1000;
}
/** Instant at which `date` (YYYY-MM-DD) has the given wall-clock time in `tz`. */
export function zoned(date: string, time: string, tz: string) { const g = new Date(`${date}T${time}Z`); return new Date(g.getTime() - tzOffset(tz, g)); }
const day = 86_400_000;

export function resolveRange(r?: string, from?: string, to?: string, tz = DEFAULT_TZ) {
  const key = (d: Date) => keyIn(d, tz); const now = new Date(); let start: Date, end = now;
  const rel = (days: number) => new Date(now.getTime() - days * day);
  if (r === "today") start = zoned(key(now), "00:00:00", tz);
  else if (r === "7d") start = rel(7); else if (r === "3m") start = rel(90);
  else if (r === "year") start = zoned(`${key(now).slice(0, 4)}-01-01`, "00:00:00", tz);
  else if (r === "custom" && from && /^\d{4}-\d{2}-\d{2}$/.test(from) && (!to || /^\d{4}-\d{2}-\d{2}$/.test(to))) {
    start = zoned(from, "00:00:00", tz); end = to ? zoned(to, "23:59:59", tz) : now;
    if (isNaN(+start) || isNaN(+end) || end < start) { start = rel(30); end = now; r = "30d"; }
  } else { start = rel(30); r = "30d"; }
  return { range: r ?? "30d", start, end };
}

export async function getDashboard(range: { start: Date; end: Date }, tz = DEFAULT_TZ) {
  const key = (d: Date) => keyIn(d, tz);
  const live = { notIn: ["CANCELLED", "REFUNDED"] as ("CANCELLED" | "REFUNDED")[] };
  const yearStart = zoned(`${key(new Date()).slice(0, 4)}-01-01`, "00:00:00", tz);
  const [orders, yearOrders, pending, products, customers, coupons, payments, stock, statusGroups, topItems, recentOrders, recentCustomers] = await Promise.all([
    prisma.order.findMany({ where: { createdAt: { gte: range.start, lte: range.end } }, select: { createdAt: true, grandTotal: true, status: true } }),
    prisma.order.findMany({ where: { createdAt: { gte: yearStart }, status: live }, select: { createdAt: true, grandTotal: true } }),
    prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED", "PROCESSING"] } } }),
    prisma.product.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    prisma.user.count({ where: { roleId: null, deletedAt: null } }),
    prisma.coupon.count({ where: { deletedAt: null } }),
    prisma.payment.findMany({ where: { status: { in: ["PAID", "REFUNDED"] }, createdAt: { gte: range.start, lte: range.end } }, select: { amount: true, refundedAmount: true, status: true } }),
    getStockLevels(),
    prisma.order.groupBy({ by: ["status"], where: { createdAt: { gte: range.start, lte: range.end } }, _count: { _all: true } }),
    prisma.orderItem.groupBy({ by: ["productId", "name"], where: { order: { createdAt: { gte: range.start, lte: range.end }, status: live } }, _sum: { quantity: true, lineTotal: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5 }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, select: { id: true, orderNumber: true, firstName: true, lastName: true, grandTotal: true, status: true, createdAt: true } }),
    prisma.user.findMany({ where: { roleId: null, deletedAt: null }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, name: true, email: true, createdAt: true } }),
  ]);
  const valid = orders.filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED");
  const sum = (a: { grandTotal: unknown }[]) => Math.round(a.reduce((s, o) => s + Number(o.grandTotal), 0) * 100) / 100;
  const todayKey = key(new Date());
  const todayOrders = yearOrders.filter((o) => key(o.createdAt) === todayKey);

  // Sales over time: daily buckets, or monthly when the range is long.
  const long = range.end.getTime() - range.start.getTime() > 92 * day;
  const bucket = (d: Date) => (long ? key(d).slice(0, 7) : key(d));
  const series = new Map<string, number>();
  for (let t = range.start.getTime(); t <= range.end.getTime(); t += day) series.set(bucket(new Date(t)), 0);
  for (const o of valid) series.set(bucket(o.createdAt), (series.get(bucket(o.createdAt)) ?? 0) + Number(o.grandTotal));
  const monthly = Array.from({ length: 12 }, (_, i) => ({ label: new Date(2000, i, 1).toLocaleString("en", { month: "short" }), value: 0 }));
  for (const o of yearOrders) monthly[Number(key(o.createdAt).slice(5, 7)) - 1].value += Number(o.grandTotal);
  const weekly = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * day); return { k: key(d), label: d.toLocaleDateString("en", { weekday: "short", timeZone: tz }), value: 0 }; });
  for (const o of yearOrders) { const w = weekly.find((x) => x.k === key(o.createdAt)); if (w) w.value += Number(o.grandTotal); }

  return {
    widgets: {
      totalSales: sum(valid), todaySales: sum(todayOrders), totalOrders: orders.length, pending,
      products, customers, lowStock: stock.filter((s) => s.level === "low").length, outOfStock: stock.filter((s) => s.level === "out").length,
      coupons, revenue: Math.round(payments.reduce((s, p) => s + (p.status === "PAID" ? Number(p.amount) - Number(p.refundedAmount) : 0), 0) * 100) / 100,
    },
    sales: [...series].map(([label, value]) => ({ label, value: Math.round(value) })),
    monthly: monthly.map((m) => ({ ...m, value: Math.round(m.value) })), weekly: weekly.map(({ label, value }) => ({ label, value: Math.round(value) })),
    statuses: statusGroups.map((g) => ({ name: g.status.replace(/_/g, " "), value: g._count._all })),
    topProducts: topItems.map((t) => ({ id: t.productId, name: t.name, qty: t._sum.quantity ?? 0, revenue: Number(t._sum.lineTotal ?? 0) })),
    recentOrders, recentCustomers,
    lowStockList: stock.filter((s) => s.level !== "ok").sort((a, b) => a.quantity - b.quantity).slice(0, 8).map((s) => ({ id: s.productId, name: s.product.name, sku: s.product.sku, qty: s.quantity, min: s.minStockAlert })),
  };
}
