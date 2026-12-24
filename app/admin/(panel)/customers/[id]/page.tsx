import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/auth";
import { deleteCustomerAction, toggleBlockAction, updateCustomerAction } from "@/app/actions/admin-people";
import { AdminForm, Input } from "@/components/admin/form";
import { ConfirmButton } from "@/components/admin/confirm";
import { Banner, PageHeader, Pill, Table, td, th, tone } from "@/components/admin/ui";
import { label } from "@/lib/services/order-admin";
import { money } from "@/lib/utils";
export const metadata = { title: "Customer" };
export const dynamic = "force-dynamic";
export default async function Customer({ params, searchParams: sp }: { params: { id: string }; searchParams: { msg?: string; kind?: string } }) {
  const me = await requirePermission("customers.read");
  const c = await prisma.user.findFirst({ where: { id: params.id, roleId: null, deletedAt: null }, include: { addresses: true, orders: { orderBy: { createdAt: "desc" }, take: 20 }, _count: { select: { prescriptions: true } } } }); if (!c) notFound();
  const spent = await prisma.order.aggregate({ where: { userId: c.id, status: { notIn: ["CANCELLED", "REFUNDED"] } }, _sum: { grandTotal: true } });
  return (
    <div className="max-w-4xl space-y-5"><PageHeader title={c.name} sub={c.email}><Pill tone={c.status === "ACTIVE" ? "green" : "red"}>{c.status.toLowerCase()}</Pill><Link href="/admin/customers" className="btn-outline">Back</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <div className="grid grid-cols-3 gap-3">{[["Orders", c.orders.length], ["Total spent", money(Number(spent._sum.grandTotal ?? 0))], ["Prescriptions", c._count.prescriptions]].map(([l, v]) => <div key={l as string} className="card p-4"><p className="text-xs text-ink/60">{l}</p><p className="text-xl font-bold text-primary">{v}</p></div>)}</div>
      {hasPermission(me, "customers.update") ? <div className="card p-5"><h2 className="mb-3 text-lg">Details</h2><AdminForm action={updateCustomerAction} hidden={{ id: c.id }}><div className="grid gap-4 sm:grid-cols-3"><Input name="name" label="Name" defaultValue={c.name} /><Input name="email" label="Email" type="email" defaultValue={c.email} /><Input name="phone" label="Phone" defaultValue={c.phone ?? ""} /></div></AdminForm></div> : <div className="card p-5 text-sm"><p>{c.name} · {c.email} · {c.phone}</p></div>}
      <section><h2 className="mb-2 text-lg">Addresses</h2>{c.addresses.length ? <ul className="grid gap-3 sm:grid-cols-2">{c.addresses.map((a) => <li key={a.id} className="card p-3 text-sm">{a.firstName} {a.lastName}{a.isDefault && " (default)"}<br />{a.line1}, {a.city}, {a.province}<br />{a.phone}</li>)}</ul> : <p className="text-sm text-ink/70">No saved addresses.</p>}</section>
      <section><h2 className="mb-2 text-lg">Purchase history</h2><Table><thead><tr><th className={th}>Order</th><th className={th}>Date</th><th className={th}>Total</th><th className={th}>Status</th></tr></thead>
        <tbody className="divide-y divide-line">{c.orders.map((o) => <tr key={o.id}><td className={td}><Link href={`/admin/orders/${o.id}`} className="font-semibold text-primary">{o.orderNumber}</Link></td><td className={td}>{o.createdAt.toLocaleDateString("en-GB")}</td><td className={td}>{money(Number(o.grandTotal))}</td><td className={td}><Pill tone={tone(o.status)}>{label(o.status)}</Pill></td></tr>)}{!c.orders.length && <tr><td className={td} colSpan={4}>No orders.</td></tr>}</tbody></Table></section>
      <div className="flex flex-wrap gap-3">
        {hasPermission(me, "customers.update") && <form action={toggleBlockAction.bind(null, c.id)}><ConfirmButton message={c.status === "ACTIVE" ? "Block this customer? They will be signed out." : "Unblock this customer?"} className="btn-outline">{c.status === "ACTIVE" ? "Block customer" : "Unblock customer"}</ConfirmButton></form>}
        {hasPermission(me, "customers.delete") && <form action={deleteCustomerAction.bind(null, c.id)}><ConfirmButton message="Delete this customer? Personal details are erased; order records are kept without them. This cannot be undone." className="btn bg-red-600 text-white hover:bg-red-700">Delete customer</ConfirmButton></form>}</div></div>
  );
}
