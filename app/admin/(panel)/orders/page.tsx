import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { Banner, PageHeader, Pager, Pill, Table, td, th, tone } from "@/components/admin/ui";
import { label } from "@/lib/services/order-admin";
import { money } from "@/lib/utils";
export const metadata = { title: "Orders" };
export const dynamic = "force-dynamic";
type SP = Record<string, string | undefined>;
const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REFUNDED"];

export default async function Orders({ searchParams: sp }: { searchParams: SP }) {
  await requirePermission("orders.read");
  const page = Math.max(1, Number(sp.page) || 1), per = 20; const from = sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? new Date(`${sp.from}T00:00:00+05:00`) : undefined, to = sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? new Date(`${sp.to}T23:59:59+05:00`) : undefined;
  const where: Prisma.OrderWhereInput = { ...(STATUSES.includes(sp.status ?? "") ? { status: sp.status as "PENDING" } : {}),
    ...(sp.q ? { OR: [{ orderNumber: { contains: sp.q } }, { email: { contains: sp.q } }, { phone: { contains: sp.q } }, { firstName: { contains: sp.q } }, { lastName: { contains: sp.q } }] } : {}),
    ...(["PENDING", "PAID", "FAILED", "REFUNDED"].includes(sp.pay ?? "") ? { payments: { some: { status: sp.pay as "PAID" } } } : {}), ...(from || to ? { createdAt: { gte: from, lte: to } } : {}) };
  const [total, rows] = await Promise.all([prisma.order.count({ where }), prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * per, take: per, include: { payments: true, _count: { select: { items: true } } } })]);
  const href = (n: number) => `/admin/orders?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(sp).filter(([k, v]) => v && k !== "msg" && k !== "kind")) as SP), page: String(n) })}`;
  const sel = "min-h-[44px] rounded-xl border border-line bg-white px-2 text-sm";
  return (
    <div><PageHeader title="Orders" sub={`${total} order${total !== 1 ? "s" : ""}`} /><Banner msg={sp.msg} kind={sp.kind} />
      <form className="mb-4 flex flex-wrap items-end gap-2"><input name="q" defaultValue={sp.q} placeholder="Order #, name, email, phone" aria-label="Search" className={`${sel} min-w-[200px] flex-1`} />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className={sel}><option value="">Any status</option>{STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
        <select name="pay" defaultValue={sp.pay ?? ""} aria-label="Payment" className={sel}><option value="">Any payment</option><option value="PENDING">Payment pending</option><option value="PAID">Paid</option><option value="FAILED">Failed</option><option value="REFUNDED">Refunded</option></select>
        <input type="date" name="from" defaultValue={sp.from} aria-label="From date" className={sel} /><input type="date" name="to" defaultValue={sp.to} aria-label="To date" className={sel} /><button className="btn-primary">Filter</button></form>
      <Table><thead><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Date</th><th className={th}>Total</th><th className={th}>Payment</th><th className={th}>Status</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((o) => (
          <tr key={o.id}><td className={td}><Link href={`/admin/orders/${o.id}`} className="font-semibold text-primary hover:underline">{o.orderNumber}</Link><span className="block text-xs text-ink/50">{o._count.items} item(s)</span></td>
            <td className={td}>{o.firstName} {o.lastName}<span className="block text-xs text-ink/50">{o.phone}</span></td><td className={td}>{o.createdAt.toLocaleDateString("en-GB")}</td><td className={td}>{money(Number(o.grandTotal))}</td>
            <td className={td}><Pill tone={o.payments[0]?.status === "PAID" ? "green" : o.payments[0]?.status === "PENDING" ? "amber" : "gray"}>{o.payments[0]?.method.replace("_", " ").toLowerCase()} · {o.payments[0]?.status.toLowerCase()}</Pill></td><td className={td}><Pill tone={tone(o.status)}>{label(o.status)}</Pill></td></tr>))}
          {!rows.length && <tr><td className={td} colSpan={6}>No orders found.</td></tr>}</tbody></Table>
      <Pager page={page} pages={Math.max(1, Math.ceil(total / per))} href={href} /></div>
  );
}
