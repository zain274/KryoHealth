import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/auth";
import { paymentStatusAction, refundAction } from "@/app/actions/admin-orders";
import { ConfirmButton } from "@/components/admin/confirm";
import { Banner, PageHeader, Pager, Pill, Table, td, th } from "@/components/admin/ui";
import { money } from "@/lib/utils";
export const metadata = { title: "Payments" };
export const dynamic = "force-dynamic";
type SP = Record<string, string | undefined>;
const sel = "min-h-[44px] rounded-xl border border-line bg-white px-2 text-sm";
export default async function Payments({ searchParams: sp }: { searchParams: SP }) {
  const u = await requirePermission("payments.manage"); const page = Math.max(1, Number(sp.page) || 1), per = 20;
  const where: Prisma.PaymentWhereInput = { ...(["PENDING", "PAID", "FAILED", "REFUNDED"].includes(sp.status ?? "") ? { status: sp.status as "PAID" } : {}), ...(["COD", "BANK_TRANSFER", "ONLINE"].includes(sp.method ?? "") ? { method: sp.method as "COD" } : {}),
    ...(sp.q ? { OR: [{ transactionId: { contains: sp.q } }, { order: { orderNumber: { contains: sp.q } } }, { order: { email: { contains: sp.q } } }] } : {}) };
  const [total, rows, agg] = await Promise.all([prisma.payment.count({ where }), prisma.payment.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * per, take: per, include: { order: { select: { id: true, orderNumber: true, firstName: true, lastName: true } } } }),
    prisma.payment.aggregate({ where: { status: "PAID" }, _sum: { amount: true, refundedAmount: true } })]);
  const href = (n: number) => `/admin/payments?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(sp).filter(([k, v]) => v && k !== "msg" && k !== "kind")) as SP), page: String(n) })}`;
  const back = `/admin/payments`;
  return (
    <div><PageHeader title="Payments" sub={`Collected: ${money(Number(agg._sum.amount ?? 0))} · Refunded: ${money(Number(agg._sum.refundedAmount ?? 0))}`} /><Banner msg={sp.msg} kind={sp.kind} />
      <form className="mb-4 flex flex-wrap gap-2"><input name="q" defaultValue={sp.q} placeholder="Order #, email or transaction ID" aria-label="Search" className={`${sel} min-w-[200px] flex-1`} />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className={sel}><option value="">Any status</option>{["PENDING", "PAID", "FAILED", "REFUNDED"].map((s) => <option key={s} value={s}>{s.toLowerCase()}</option>)}</select>
        <select name="method" defaultValue={sp.method ?? ""} aria-label="Method" className={sel}><option value="">Any method</option><option value="COD">Cash on delivery</option><option value="BANK_TRANSFER">Bank transfer</option><option value="ONLINE">Online</option></select><button className="btn-primary">Filter</button></form>
      <Table><thead><tr><th className={th}>Order</th><th className={th}>Method</th><th className={th}>Amount</th><th className={th}>Status</th><th className={th}>Transaction</th><th className={th}>Manage</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((p) => (
          <tr key={p.id}><td className={td}><Link href={`/admin/orders/${p.order.id}`} className="font-semibold text-primary hover:underline">{p.order.orderNumber}</Link><span className="block text-xs text-ink/50">{p.order.firstName} {p.order.lastName}</span></td>
            <td className={td}>{p.method.replace("_", " ").toLowerCase()}</td><td className={td}>{money(Number(p.amount))}{Number(p.refundedAmount) > 0 && <span className="block text-xs text-red-600">refunded {money(Number(p.refundedAmount))}</span>}</td>
            <td className={td}><Pill tone={p.status === "PAID" ? "green" : p.status === "PENDING" ? "amber" : "gray"}>{p.status.toLowerCase()}</Pill>{p.paidAt && <span className="block text-xs text-ink/50">{p.paidAt.toLocaleDateString("en-GB")}</span>}</td><td className={td}>{p.transactionId ?? "—"}</td>
            <td className={td}>{Number(p.refundedAmount) === 0 && p.status !== "REFUNDED" && (
              <form action={paymentStatusAction} className="flex flex-wrap items-center gap-1.5"><input type="hidden" name="paymentId" value={p.id} /><input type="hidden" name="back" value={back} />
                <input name="transactionId" placeholder="Txn ID" defaultValue={p.transactionId ?? ""} aria-label="Transaction ID" className={`${sel} w-28`} />
                {p.status !== "PAID" && <button name="status" value="PAID" className="btn-outline !min-h-[44px] !px-3">{p.method === "BANK_TRANSFER" ? "Verify" : "Mark paid"}</button>}{p.status !== "FAILED" && p.status !== "PAID" && <button name="status" value="FAILED" className="btn-outline !min-h-[44px] !px-3">Failed</button>}
                {p.status !== "PENDING" && <button name="status" value="PENDING" className="btn-outline !min-h-[44px] !px-3">Reset</button>}</form>)}
              {p.status === "PAID" && hasPermission(u, "orders.refund") && <details className="mt-1"><summary className="cursor-pointer text-secondary">Refund</summary>
                <form action={refundAction} className="mt-2 flex flex-wrap items-center gap-1.5"><input type="hidden" name="paymentId" value={p.id} /><input type="hidden" name="back" value={back} />
                  <input name="amount" type="number" step="0.01" placeholder="Full" aria-label="Refund amount" className={`${sel} w-24`} /><label className="flex items-center gap-1 text-xs"><input type="checkbox" name="restock" defaultChecked />restock</label>
                  <ConfirmButton message="Issue this refund?" className="btn !min-h-[44px] bg-red-600 !px-3 text-white">Refund</ConfirmButton></form></details>}</td></tr>))}
          {!rows.length && <tr><td className={td} colSpan={6}>No payments.</td></tr>}</tbody></Table>
      <Pager page={page} pages={Math.max(1, Math.ceil(total / per))} href={href} /></div>
  );
}
