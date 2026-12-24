import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/auth";
import { pickable, label } from "@/lib/services/order-admin";
import { refundAction, updateOrderStatusAction } from "@/app/actions/admin-orders";
import { ConfirmButton } from "@/components/admin/confirm";
import { Banner, PageHeader, Pill, Table, td, th, tone } from "@/components/admin/ui";
import { money } from "@/lib/utils";
export const metadata = { title: "Order" };
export const dynamic = "force-dynamic";
const sel = "min-h-[44px] rounded-xl border border-line bg-white px-2 text-sm";

export default async function OrderPage({ params, searchParams: sp }: { params: { id: string }; searchParams: { msg?: string; kind?: string } }) {
  const u = await requirePermission("orders.read");
  const o = await prisma.order.findUnique({ where: { id: params.id }, include: { items: true, payments: true, user: { select: { id: true } }, prescription: true, shippingMethod: true } });
  if (!o) notFound();
  const hist = (Array.isArray(o.statusHistory) ? o.statusHistory : []) as { status: string; at: string; by?: string; note?: string }[];
  const back = `/admin/orders/${o.id}`, next = pickable(o.status);
  const paidWarn = o.status === "CANCELLED" && o.payments.some((p) => p.status === "PAID");
  return (
    <div className="max-w-5xl"><PageHeader title={o.orderNumber} sub={`Placed ${o.createdAt.toLocaleString("en-GB")}`}>
      <Pill tone={tone(o.status)}>{label(o.status)}</Pill><Link href={`/admin/orders/${o.id}/invoice`} className="btn-outline">Print invoice</Link><a href={`/api/admin/orders/${o.id}/invoice`} className="btn-outline">Download PDF</a><Link href="/admin/orders" className="btn-outline">Back</Link></PageHeader>
      <Banner msg={sp.msg} kind={sp.kind} />{paidWarn && <Banner kind="err" msg="This order is cancelled but its payment is still marked PAID. Issue a refund below." />}
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Table><thead><tr><th className={th}>Item</th><th className={th}>Price</th><th className={th}>Qty</th><th className={th}>Total</th></tr></thead>
            <tbody className="divide-y divide-line">{o.items.map((i) => <tr key={i.id}><td className={td}>{i.name}<span className="block text-xs text-ink/50">{i.sku}</span></td><td className={td}>{money(Number(i.unitPrice))}</td><td className={td}>{i.quantity}</td><td className={td}>{money(Number(i.lineTotal))}</td></tr>)}</tbody>
            <tfoot className="border-t border-line text-sm">{[["Subtotal", o.subtotal], [`Discount${o.couponCode ? ` (${o.couponCode})` : ""}`, o.discountTotal], ["Shipping", o.shippingTotal], ["Tax", o.taxTotal]].map(([l, v]) => <tr key={l as string}><td colSpan={3} className={`${td} text-right`}>{l as string}</td><td className={td}>{money(Number(v))}</td></tr>)}
              <tr className="font-bold"><td colSpan={3} className={`${td} text-right`}>Grand total</td><td className={td}>{money(Number(o.grandTotal))}</td></tr></tfoot></Table>
          {hasPermission(u, "orders.update") && next.length > 0 && <form action={updateOrderStatusAction} className="card flex flex-wrap items-end gap-3 p-4"><input type="hidden" name="orderId" value={o.id} /><input type="hidden" name="back" value={back} />
            <label className="text-sm font-medium">Move to<select name="status" className={`${sel} mt-1 block`}>{next.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></label>
            <label className="min-w-[180px] flex-1 text-sm font-medium">Note (optional)<input name="note" maxLength={300} className={`${sel} mt-1 block w-full`} /></label>
            <ConfirmButton message="Update this order's status? Cancelling returns stock and releases the coupon." className="btn-primary">Update status</ConfirmButton></form>}
          <section className="card p-4"><h2 className="mb-3 text-base">History</h2><ol className="space-y-2 text-sm">{hist.map((h, i) => <li key={i} className="flex flex-wrap gap-x-3"><Pill tone={tone(h.status)}>{label(h.status)}</Pill><span className="text-ink/60">{new Date(h.at).toLocaleString("en-GB")}</span>{h.by && <span>by {h.by}</span>}{h.note && <span className="text-ink/70">“{h.note}”</span>}</li>)}</ol></section>
        </div>
        <aside className="space-y-5 text-sm">
          <section className="card space-y-1 p-4"><h2 className="text-base">Customer</h2><p className="font-semibold">{o.firstName} {o.lastName}</p><p>{o.email}</p><p>{o.phone}</p>{o.user && hasPermission(u, "customers.read") && <Link href={`/admin/customers/${o.user.id}`} className="text-secondary">View profile</Link>}</section>
          <section className="card space-y-1 p-4"><h2 className="text-base">Ship to</h2><p>{o.addressLine}</p><p>{o.city}, {o.province} {o.postalCode}</p>{o.shippingMethod && <p className="text-ink/60">{o.shippingMethod.name}</p>}{o.notes && <p className="mt-2 rounded-lg bg-surface p-2">Note: {o.notes}</p>}</section>
          {o.prescription && <section className="card p-4"><h2 className="text-base">Prescription</h2><p>Status: {o.prescription.status.toLowerCase()}</p>{hasPermission(u, "prescriptions.verify") && <Link href={`/admin/prescriptions/${o.prescription.id}`} className="text-secondary">Open</Link>}</section>}
          {o.payments.map((p) => (
            <section key={p.id} className="card space-y-2 p-4"><h2 className="text-base">Payment</h2><p>{p.method.replace("_", " ")} · <Pill tone={p.status === "PAID" ? "green" : p.status === "PENDING" ? "amber" : "gray"}>{p.status.toLowerCase()}</Pill></p>
              <p>{money(Number(p.amount))}{Number(p.refundedAmount) > 0 && <span className="text-red-600"> (refunded {money(Number(p.refundedAmount))})</span>}</p>{p.transactionId && <p className="text-ink/60">Txn: {p.transactionId}</p>}
              {p.status === "PAID" && hasPermission(u, "orders.refund") && (
                <form action={refundAction} className="space-y-2 border-t border-line pt-3"><input type="hidden" name="paymentId" value={p.id} /><input type="hidden" name="back" value={back} />
                  <label className="block font-medium">Refund amount<input name="amount" type="number" step="0.01" min="0.01" placeholder={`Full: ${Number(p.amount) - Number(p.refundedAmount)}`} className={`${sel} mt-1 block w-full`} /></label>
                  <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" name="restock" defaultChecked className="h-5 w-5 accent-[#078F91]" />Return items to stock (full refund)</label>
                  <input name="note" placeholder="Reason (optional)" maxLength={300} className={`${sel} w-full`} />
                  <ConfirmButton message="Issue this refund? This cannot be undone." className="btn w-full bg-red-600 text-white hover:bg-red-700">Refund</ConfirmButton></form>)}</section>))}
        </aside></div></div>
  );
}
