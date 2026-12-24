import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { deleteSupplierAction } from "@/app/actions/admin-ops";
import { SupplierForm } from "@/components/admin/ops-forms";
import { ConfirmButton } from "@/components/admin/confirm";
import { PageHeader, Table, td, th } from "@/components/admin/ui";
import { money } from "@/lib/utils";
export const metadata = { title: "Supplier" };
export const dynamic = "force-dynamic";
export default async function Supplier({ params }: { params: { id: string } }) {
  await requirePermission("suppliers.manage");
  const s = await prisma.supplier.findFirst({ where: { id: params.id, deletedAt: null }, include: { purchases: { orderBy: { createdAt: "desc" }, take: 20, include: { items: { include: { product: { select: { name: true, sku: true } } } } } } } }); if (!s) notFound();
  const products = new Map<string, { name: string; sku: string; qty: number }>();
  for (const p of s.purchases) for (const i of p.items) { const c = products.get(i.productId) ?? { name: i.product.name, sku: i.product.sku, qty: 0 }; c.qty += i.quantity; products.set(i.productId, c); }
  return (
    <div className="max-w-4xl space-y-5"><PageHeader title={s.name}><Link href="/admin/purchases/new" className="btn-primary">New purchase</Link><Link href="/admin/suppliers" className="btn-outline">Back</Link></PageHeader><SupplierForm s={s} />
      <section><h2 className="mb-2 text-lg">Purchase history</h2><Table><thead><tr><th className={th}>PO</th><th className={th}>Date</th><th className={th}>Items</th><th className={th}>Total</th></tr></thead>
        <tbody className="divide-y divide-line">{s.purchases.map((p) => <tr key={p.id}><td className={`${td} font-semibold`}>{p.purchaseNumber}</td><td className={td}>{p.createdAt.toLocaleDateString("en-GB")}</td><td className={td}>{p.items.length}</td><td className={td}>{money(Number(p.total))}</td></tr>)}{!s.purchases.length && <tr><td className={td} colSpan={4}>No purchases yet.</td></tr>}</tbody></Table></section>
      <section><h2 className="mb-2 text-lg">Products supplied</h2>{products.size ? <ul className="grid gap-2 sm:grid-cols-2">{[...products.values()].map((p) => <li key={p.sku} className="card p-3 text-sm">{p.name}<span className="block text-xs text-ink/50">{p.sku} · {p.qty} units received</span></li>)}</ul> : <p className="text-sm text-ink/70">None yet.</p>}</section>
      <form action={deleteSupplierAction.bind(null, s.id)} className="card border-red-200 p-5"><ConfirmButton message="Delete this supplier? With purchase history it is archived instead." className="btn bg-red-600 text-white hover:bg-red-700">Delete supplier</ConfirmButton></form></div>
  );
}
