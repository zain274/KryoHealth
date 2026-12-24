import Link from "next/link";
import { hasPermission, requireAdmin } from "@/lib/auth";
import { getDashboard, resolveRange } from "@/lib/services/analytics";
import { getSettings } from "@/lib/services/settings";
import { SalesLine, StatusPie, TopBars, ValueBars } from "@/components/admin/charts";
import { Pill, Table, td, th } from "@/components/admin/ui";
import { money } from "@/lib/utils";
export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";
type SP = { range?: string; from?: string; to?: string; denied?: string };
const RANGES = [["today", "Today"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["3m", "Last 3 months"], ["year", "This year"], ["custom", "Custom range"]];

export default async function Dashboard({ searchParams: sp }: { searchParams: SP }) {
  const u = await requireAdmin();
  const denied = sp.denied && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">You don&apos;t have the <code>{sp.denied}</code> permission.</p>;
  if (!hasPermission(u, "reports.read") && !hasPermission(u, "orders.read")) return (
    <div>{denied}<section className="card p-6"><h1 className="text-2xl">Welcome, {u.name}</h1><p className="mt-1 text-sm text-ink/70">Use the menu to open the modules your role can manage.</p></section></div>);
  const tz = (await getSettings())["site.timezone"];
  const r = resolveRange(sp.range, sp.from, sp.to, tz);
  const d = await getDashboard(r, tz);
  const w = d.widgets;
  const cards: [string, string | number, string?][] = [["Total Sales", money(w.totalSales)], ["Today's Sales", money(w.todaySales)], ["Total Orders", w.totalOrders], ["Pending Orders", w.pending],
    ["Total Products", w.products], ["Customers", w.customers], ["Low Stock", w.lowStock], ["Out of Stock", w.outOfStock], ["Coupons", w.coupons], ["Revenue (paid)", money(w.revenue)]];
  const chart = (title: string, node: React.ReactNode, span = "") => <section className={`card p-4 ${span}`}><h2 className="mb-2 text-base">{title}</h2><div className="h-64">{node}</div></section>;
  return (
    <div className="space-y-5">{denied}
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl">Dashboard</h1><p className="text-sm text-ink/70">Live figures from your database. Sales exclude cancelled and refunded orders.</p></div>
        <form className="flex flex-wrap items-end gap-2 text-sm">
          <label className="block"><span className="sr-only">Range</span><select name="range" defaultValue={r.range} className="min-h-[44px] rounded-xl border border-line bg-white px-3">{RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="block"><span className="mb-0.5 block text-xs text-ink/60">From</span><input type="date" name="from" defaultValue={sp.from} className="min-h-[44px] rounded-xl border border-line px-2" /></label>
          <label className="block"><span className="mb-0.5 block text-xs text-ink/60">To</span><input type="date" name="to" defaultValue={sp.to} className="min-h-[44px] rounded-xl border border-line px-2" /></label>
          <button className="btn-primary">Apply</button></form></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{cards.map(([l, v]) => <div key={l} className="card p-4"><p className="text-xs text-ink/60">{l}</p><p className="mt-1 text-xl font-bold text-primary">{v}</p></div>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        {chart("Sales overview", <SalesLine data={d.sales} />, "lg:col-span-2")}
        {chart("Monthly revenue (this year)", <ValueBars data={d.monthly} />)}{chart("Weekly sales (last 7 days)", <ValueBars data={d.weekly} color="#078F91" />)}
        {chart("Order statistics", <StatusPie data={d.statuses} />)}{chart("Best selling products", <TopBars data={d.topProducts} />)}</div>
      <div className="grid gap-4 xl:grid-cols-2">
        <section><h2 className="mb-2 text-base">Recent orders</h2><Table><thead><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Total</th><th className={th}>Status</th></tr></thead>
          <tbody className="divide-y divide-line">{d.recentOrders.map((o) => <tr key={o.id}><td className={`${td} font-semibold`}>{o.orderNumber}</td><td className={td}>{o.firstName} {o.lastName}</td><td className={td}>{money(Number(o.grandTotal))}</td><td className={td}><Pill>{o.status.replace(/_/g, " ")}</Pill></td></tr>)}
            {!d.recentOrders.length && <tr><td className={td} colSpan={4}>No orders yet.</td></tr>}</tbody></Table></section>
        <section><h2 className="mb-2 text-base">Top products</h2><Table><thead><tr><th className={th}>Product</th><th className={th}>Units</th><th className={th}>Revenue</th></tr></thead>
          <tbody className="divide-y divide-line">{d.topProducts.map((p) => <tr key={p.id}><td className={td}>{p.name}</td><td className={td}>{p.qty}</td><td className={td}>{money(p.revenue)}</td></tr>)}{!d.topProducts.length && <tr><td className={td} colSpan={3}>No sales in this period.</td></tr>}</tbody></Table></section>
        <section><h2 className="mb-2 text-base">Recent customers</h2><Table><thead><tr><th className={th}>Name</th><th className={th}>Email</th><th className={th}>Joined</th></tr></thead>
          <tbody className="divide-y divide-line">{d.recentCustomers.map((c) => <tr key={c.id}><td className={td}>{c.name}</td><td className={td}>{c.email}</td><td className={td}>{c.createdAt.toLocaleDateString("en-GB")}</td></tr>)}{!d.recentCustomers.length && <tr><td className={td} colSpan={3}>No customers yet.</td></tr>}</tbody></Table></section>
        <section><h2 className="mb-2 flex justify-between text-base">Stock alerts <Link href="/admin/inventory?level=alerts" className="text-sm text-secondary">View all</Link></h2><Table><thead><tr><th className={th}>Product</th><th className={th}>Stock</th><th className={th}>Alert at</th></tr></thead>
          <tbody className="divide-y divide-line">{d.lowStockList.map((s) => <tr key={s.id}><td className={td}>{s.name}<span className="block text-xs text-ink/50">{s.sku}</span></td><td className={td}><Pill tone={s.qty <= 0 ? "red" : "amber"}>{s.qty <= 0 ? "Out" : s.qty}</Pill></td><td className={td}>{s.min}</td></tr>)}{!d.lowStockList.length && <tr><td className={td} colSpan={3}>All stock levels are healthy.</td></tr>}</tbody></Table></section>
      </div></div>
  );
}
