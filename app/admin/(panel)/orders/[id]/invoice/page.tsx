import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/lib/services/settings";
import { PrintButton } from "@/components/admin/print-button";
import { money } from "@/lib/utils";
export const metadata = { title: "Invoice" };
export const dynamic = "force-dynamic";
export default async function Invoice({ params }: { params: { id: string } }) {
  await requirePermission("orders.read");
  const o = await prisma.order.findUnique({ where: { id: params.id }, include: { items: true, payments: true } }); if (!o) notFound();
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-3xl space-y-6 bg-white p-6 print:p-0">
      <div className="flex gap-2 print:hidden"><PrintButton /><a href={`/api/admin/orders/${o.id}/invoice`} className="btn-outline">Download PDF</a><Link href={`/admin/orders/${o.id}`} className="btn-outline">Back</Link></div>
      <header className="flex justify-between"><div><h1 className="text-2xl">{s["site.name"]}</h1><p className="text-sm">{s["contact.email"]} · {s["contact.phone"]}</p><p className="text-sm">{s["contact.address"]}</p></div><div className="text-right"><p className="text-xl font-bold text-primary">INVOICE</p><p className="text-sm">#{o.orderNumber}</p><p className="text-sm">{o.createdAt.toLocaleDateString("en-GB")}</p></div></header>
      <section className="text-sm"><p className="font-bold">Bill to</p><p>{o.firstName} {o.lastName}</p><p>{o.addressLine}, {o.city}, {o.province} {o.postalCode}</p><p>{o.phone} · {o.email}</p><p className="mt-2">Payment: {o.payments[0]?.method.replace("_", " ").toLowerCase()} ({o.payments[0]?.status.toLowerCase()})</p></section>
      <table className="w-full text-sm"><thead><tr className="border-b border-line text-left"><th className="py-2">Item</th><th>Qty</th><th>Price</th><th className="text-right">Total</th></tr></thead>
        <tbody>{o.items.map((i) => <tr key={i.id} className="border-b border-line"><td className="py-2">{i.name}</td><td>{i.quantity}</td><td>{money(Number(i.unitPrice))}</td><td className="text-right">{money(Number(i.lineTotal))}</td></tr>)}</tbody></table>
      <dl className="ml-auto w-64 space-y-1 text-sm">{[["Subtotal", o.subtotal], ["Discount", o.discountTotal], ["Shipping", o.shippingTotal], ["Tax", o.taxTotal]].map(([l, v]) => <div key={l as string} className="flex justify-between"><dt>{l as string}</dt><dd>{money(Number(v))}</dd></div>)}<div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Total</dt><dd>{money(Number(o.grandTotal))}</dd></div></dl>
    </div>
  );
}
