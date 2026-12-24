import { Prisma } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { getStockLevels } from "@/lib/services/inventory";
import { stockAction } from "@/app/actions/admin-catalog";
import { Banner, PageHeader, Pager, Pill, Table, td, th } from "@/components/admin/ui";
import { money } from "@/lib/utils";
export const metadata = { title: "Inventory" };
export const dynamic = "force-dynamic";
type SP = Record<string, string | undefined>;
const sel = "min-h-[44px] rounded-xl border border-line bg-white px-2 text-sm";

export default async function Inventory({ searchParams: sp }: { searchParams: SP }) {
  await requirePermission("inventory.manage");
  const tab = sp.tab === "history" ? "history" : "stock"; const page = Math.max(1, Number(sp.page) || 1), per = 25;
  const tabs = (
    <div role="tablist" className="mb-4 flex gap-5 border-b border-line">{[["stock", "Current stock"], ["history", "Movement history"]].map(([k, l]) => (
      <Link key={k} role="tab" aria-selected={tab === k} href={`/admin/inventory?tab=${k}`} className={`-mb-px flex min-h-[44px] items-center border-b-2 text-sm font-semibold ${tab === k ? "border-secondary text-secondary" : "border-transparent text-ink/60"}`}>{l}</Link>))}</div>);

  if (tab === "history") {
    const where: Prisma.StockMovementWhereInput = { ...(sp.type ? { type: sp.type as "SALE" } : {}), ...(sp.q ? { product: { OR: [{ name: { contains: sp.q } }, { sku: { contains: sp.q } }] } } : {}) };
    const [total, rows] = await Promise.all([prisma.stockMovement.count({ where }), prisma.stockMovement.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * per, take: per, include: { product: { select: { name: true, sku: true } } } })]);
    const href = (n: number) => `/admin/inventory?${new URLSearchParams({ tab: "history", ...(sp.q ? { q: sp.q } : {}), ...(sp.type ? { type: sp.type } : {}), page: String(n) })}`;
    return (
      <div><PageHeader title="Inventory" sub="Every stock change is recorded." />{tabs}
        <form className="mb-4 flex flex-wrap gap-2"><input type="hidden" name="tab" value="history" /><input name="q" defaultValue={sp.q} placeholder="Product name or SKU" aria-label="Search" className={`${sel} min-w-[200px] flex-1`} />
          <select name="type" defaultValue={sp.type ?? ""} aria-label="Type" className={sel}><option value="">All types</option>{["STOCK_IN", "STOCK_OUT", "ADJUSTMENT", "SALE", "RETURN", "CANCEL_RESTORE", "PURCHASE"].map((t) => <option key={t} value={t}>{t.replace("_", " ").toLowerCase()}</option>)}</select><button className="btn-primary">Filter</button></form>
        <Table><thead><tr><th className={th}>When</th><th className={th}>Product</th><th className={th}>Type</th><th className={th}>Change</th><th className={th}>Balance</th><th className={th}>Ref / note</th></tr></thead>
          <tbody className="divide-y divide-line">{rows.map((m) => <tr key={m.id}><td className={td}>{m.createdAt.toLocaleString("en-GB")}</td><td className={td}>{m.product.name}<span className="block text-xs text-ink/50">{m.product.sku}</span></td><td className={td}><Pill>{m.type.replace("_", " ").toLowerCase()}</Pill></td>
            <td className={`${td} font-semibold ${m.quantity < 0 ? "text-red-600" : "text-accent"}`}>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</td><td className={td}>{m.balanceAfter}</td><td className={td}>{[m.reference, m.batchNumber && `batch ${m.batchNumber}`, m.note].filter(Boolean).join(" · ")}</td></tr>)}
            {!rows.length && <tr><td className={td} colSpan={6}>No movements.</td></tr>}</tbody></Table>
        <Pager page={page} pages={Math.max(1, Math.ceil(total / per))} href={href} /></div>);
  }

  const all = await getStockLevels();
  const now = Date.now(), soon = all.filter((s) => s.product.expiryDate && +s.product.expiryDate - now < 60 * 86400_000 && s.quantity > 0).length;
  const stats = [["Units in stock", all.reduce((s, x) => s + x.quantity, 0)], ["Stock value (at cost)", money(all.reduce((s, x) => s + x.quantity * Number(x.product.costPrice ?? 0), 0))], ["Low stock", all.filter((s) => s.level === "low").length], ["Out of stock", all.filter((s) => s.level === "out").length], ["Expiring ≤ 60 days", soon]];
  const list = all.filter((s) => (!sp.level || (sp.level === "alerts" ? s.level !== "ok" : s.level === sp.level)) && (!sp.q || `${s.product.name} ${s.product.sku}`.toLowerCase().includes(sp.q.toLowerCase()))).sort((a, b) => a.quantity - b.quantity);
  const slice = list.slice((page - 1) * per, page * per);
  const href = (n: number) => `/admin/inventory?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.level ? { level: sp.level } : {}), page: String(n) })}`;
  return (
    <div><PageHeader title="Inventory" sub="Add, remove or set stock. Stock can never go below zero." />{tabs}<Banner msg={sp.msg} kind={sp.kind} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">{stats.map(([l, v]) => <div key={l} className="card p-4"><p className="text-xs text-ink/60">{l}</p><p className="text-xl font-bold text-primary">{v}</p></div>)}</div>
      <form className="mb-4 flex flex-wrap gap-2"><input name="q" defaultValue={sp.q} placeholder="Product name or SKU" aria-label="Search" className={`${sel} min-w-[200px] flex-1`} />
        <select name="level" defaultValue={sp.level ?? ""} aria-label="Level" className={sel}><option value="">All levels</option><option value="alerts">Low + out</option><option value="low">Low stock</option><option value="out">Out of stock</option><option value="ok">Healthy</option></select><button className="btn-primary">Filter</button></form>
      <Table><thead><tr><th className={th}>Product</th><th className={th}>Stock</th><th className={th}>Alert at</th><th className={th}>Update stock</th></tr></thead>
        <tbody className="divide-y divide-line">{slice.map((s) => (
          <tr key={s.id}><td className={td}><Link href={`/admin/products/${s.productId}`} className="font-semibold text-primary hover:underline">{s.product.name}</Link><span className="block text-xs text-ink/50">{s.product.sku} · {s.product.category.name}</span></td>
            <td className={td}><Pill tone={s.level === "out" ? "red" : s.level === "low" ? "amber" : "green"}>{s.quantity}</Pill></td><td className={td}>{s.minStockAlert}</td>
            <td className={td}><form action={stockAction} className="flex flex-wrap items-center gap-1.5"><input type="hidden" name="productId" value={s.productId} />
              <select name="type" aria-label={`Action for ${s.product.name}`} className={sel}><option value="STOCK_IN">Stock in (+)</option><option value="STOCK_OUT">Stock out (−)</option><option value="ADJUSTMENT">Set to</option></select>
              <input name="qty" type="number" min="0" step="1" required aria-label="Quantity" className={`${sel} w-20`} /><input name="batchNumber" placeholder="Batch" aria-label="Batch number" className={`${sel} w-24`} /><input name="expiryDate" type="date" aria-label="Expiry date" className={`${sel} w-36`} /><input name="note" placeholder="Note" aria-label="Note" className={`${sel} w-28`} />
              <button className="btn-outline !min-h-[44px] !px-3">Apply</button></form></td></tr>))}
          {!slice.length && <tr><td className={td} colSpan={4}>No products match.</td></tr>}</tbody></Table>
      <Pager page={page} pages={Math.max(1, Math.ceil(list.length / per))} href={href} /></div>
  );
}
