import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { createPurchaseAction } from "@/app/actions/admin-ops";
import { PurchaseRows } from "@/components/admin/purchase-form";
import { Banner, PageHeader } from "@/components/admin/ui";
export const metadata = { title: "New purchase" };
export const dynamic = "force-dynamic";
export default async function NewPurchase({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("suppliers.manage"); await requirePermission("inventory.manage");
  const [suppliers, products] = await Promise.all([prisma.supplier.findMany({ where: { deletedAt: null, isActive: true }, orderBy: { name: "asc" } }), prisma.product.findMany({ where: { deletedAt: null }, select: { sku: true, name: true }, orderBy: { name: "asc" }, take: 2000 })]);
  return (
    <div className="max-w-4xl"><PageHeader title="New purchase"><Link href="/admin/purchases" className="btn-outline">Back</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      {!suppliers.length ? <p className="card p-6 text-sm">Add a supplier first. <Link href="/admin/suppliers/new" className="font-semibold text-secondary">Add supplier</Link></p> : (
        <form action={createPurchaseAction} className="card space-y-4 p-5"><label className="block text-sm font-medium">Supplier *<select name="supplierId" required className="mt-1 block min-h-[44px] w-full max-w-sm rounded-xl border border-line px-2"><option value="">Choose…</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <PurchaseRows skus={products} /><label className="block text-sm font-medium">Note<input name="note" maxLength={300} className="mt-1 block min-h-[44px] w-full rounded-xl border border-line px-3" /></label>
          <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" name="updateCost" defaultChecked className="h-5 w-5 accent-[#078F91]" />Update each product&apos;s cost price to this unit cost</label><button className="btn-primary">Receive purchase</button></form>)}</div>
  );
}
