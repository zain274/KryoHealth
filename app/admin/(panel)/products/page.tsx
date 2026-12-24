import Link from "next/link";
import { Prisma } from "@prisma/client";
import { Copy, Download, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { hasPermission, requirePermission } from "@/lib/auth";
import { bulkProductsAction, deleteProductAction, duplicateProductAction, importProductsAction } from "@/app/actions/admin-catalog";
import { Banner, PageHeader, Pager, Pill, Table, td, th } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/confirm";
import { money } from "@/lib/utils";
export const metadata = { title: "Products" };
export const dynamic = "force-dynamic";
type SP = Record<string, string | undefined>;
const SORTS: Record<string, Prisma.ProductOrderByWithRelationInput> = { new: { createdAt: "desc" }, name: { name: "asc" }, price_asc: { regularPrice: "asc" }, price_desc: { regularPrice: "desc" }, sold: { soldCount: "desc" } };

export default async function Products({ searchParams: sp }: { searchParams: SP }) {
  const u = await requirePermission("products.read");
  const page = Math.max(1, Number(sp.page) || 1), per = 20;
  const where: Prisma.ProductWhereInput = { deletedAt: null,
    ...(sp.q ? { OR: [{ name: { contains: sp.q } }, { sku: { contains: sp.q } }, { barcode: { contains: sp.q } }] } : {}),
    ...(sp.category ? { categoryId: sp.category } : {}), ...(sp.brand ? { brand: { slug: sp.brand } } : {}),
    ...(["ACTIVE", "DRAFT", "INACTIVE"].includes(sp.status ?? "") ? { status: sp.status as "ACTIVE" } : {}) };
  const [total, rows, cats, brands] = await Promise.all([prisma.product.count({ where }),
    prisma.product.findMany({ where, orderBy: SORTS[sp.sort ?? "new"] ?? SORTS.new, skip: (page - 1) * per, take: per, include: { category: true, brand: true, inventory: true, images: { take: 1 } } }),
    prisma.category.findMany({ where: { parentId: null }, orderBy: { name: "asc" } }), prisma.brand.findMany({ orderBy: { name: "asc" } })]);
  const href = (n: number) => `/admin/products?${new URLSearchParams({ ...(Object.fromEntries(Object.entries(sp).filter(([, v]) => v)) as SP), page: String(n) })}`;
  const can = (p: Parameters<typeof hasPermission>[1]) => hasPermission(u, p);
  const sel = "min-h-[44px] rounded-xl border border-line bg-white px-2 text-sm";
  return (
    <div>
      <PageHeader title="Products" sub={`${total} product${total !== 1 ? "s" : ""}`}>
        {can("products.update") && <Link href="/admin/products/images" className="btn-outline">Bulk photos</Link>}
        <a href="/api/admin/products/export" className="btn-outline"><Download className="h-4 w-4" aria-hidden />Export CSV</a>
        {can("products.create") && <Link href="/admin/products/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Add product</Link>}</PageHeader>
      <Banner msg={sp.msg} kind={sp.kind} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search name, SKU, barcode" aria-label="Search" className={`${sel} min-w-[200px] flex-1`} />
        <select name="category" defaultValue={sp.category ?? ""} aria-label="Category" className={sel}><option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="brand" defaultValue={sp.brand ?? ""} aria-label="Brand" className={sel}><option value="">All brands</option>{brands.map((b) => <option key={b.id} value={b.slug}>{b.name}</option>)}</select>
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className={sel}><option value="">Any status</option><option value="ACTIVE">Active</option><option value="DRAFT">Draft</option><option value="INACTIVE">Inactive</option></select>
        <select name="sort" defaultValue={sp.sort ?? "new"} aria-label="Sort" className={sel}><option value="new">Newest</option><option value="name">Name</option><option value="price_asc">Price ↑</option><option value="price_desc">Price ↓</option><option value="sold">Best selling</option></select>
        <button className="btn-primary">Filter</button></form>

      <form action={bulkProductsAction}>
        <Table><thead><tr><th className={th}><span className="sr-only">Select</span></th><th className={th}>Product</th><th className={th}>Category</th><th className={th}>Price</th><th className={th}>Stock</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
          <tbody className="divide-y divide-line">{rows.map((p) => { const q = p.inventory?.quantity ?? 0; return (
            <tr key={p.id}><td className={td}><input type="checkbox" name="ids" value={p.id} aria-label={`Select ${p.name}`} className="h-5 w-5 accent-[#078F91]" /></td>
              <td className={td}><Link href={`/admin/products/${p.id}`} className="font-semibold text-primary hover:underline">{p.name}</Link><span className="block text-xs text-ink/50">{p.sku}{p.brand && ` · ${p.brand.name}`}{p.prescriptionRequired && " · Rx"}</span></td>
              <td className={td}>{p.category.name}</td>
              <td className={td}>{money(Number(p.salePrice ?? p.regularPrice))}{p.salePrice != null && <s className="block text-xs text-ink/50">{money(Number(p.regularPrice))}</s>}</td>
              <td className={td}><Pill tone={q <= 0 ? "red" : q <= (p.inventory?.minStockAlert ?? 10) ? "amber" : "green"}>{q}</Pill></td>
              <td className={td}><Pill tone={p.status === "ACTIVE" ? "green" : p.status === "DRAFT" ? "amber" : "gray"}>{p.status.toLowerCase()}</Pill></td>
              <td className={td}><div className="flex gap-1">
                <Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Pencil className="h-4 w-4" /></Link>
                {can("products.create") && <ConfirmButton message="Duplicate this product as a draft?" formAction={duplicateProductAction.bind(null, p.id)} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Copy className="h-4 w-4" /><span className="sr-only">Duplicate {p.name}</span></ConfirmButton>}
                {can("products.delete") && <ConfirmButton message={`Delete “${p.name}”? Products with order history are archived instead.`} formAction={deleteProductAction.bind(null, p.id)} className="grid h-11 w-11 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /><span className="sr-only">Delete {p.name}</span></ConfirmButton>}</div></td></tr>); })}
            {!rows.length && <tr><td className={td} colSpan={7}>No products found.</td></tr>}</tbody></Table>
        {rows.length > 0 && <div className="card mt-3 flex flex-wrap items-end gap-3 p-3 text-sm">
          <span className="font-semibold">Bulk actions for selected:</span>
          <label className="block"><span className="mb-0.5 block text-xs text-ink/60">Value (price % change, or stock)</span><input name="value" type="number" step="any" className={`${sel} w-32`} /></label>
          {can("products.update") && <><button name="intent" value="price" className="btn-outline">Change price %</button><button name="intent" value="activate" className="btn-outline">Activate</button><button name="intent" value="deactivate" className="btn-outline">Deactivate</button></>}
          {can("inventory.manage") && <button name="intent" value="stock" className="btn-outline">Set stock</button>}
          {can("products.delete") && <ConfirmButton name="intent" value="delete" message="Delete the selected products?" className="btn bg-red-600 text-white hover:bg-red-700">Delete</ConfirmButton>}</div>}
      </form>
      <Pager page={page} pages={Math.max(1, Math.ceil(total / per))} href={href} />

      {can("products.create") && can("products.update") && <form action={importProductsAction} encType="multipart/form-data" className="card mt-6 flex flex-wrap items-end gap-3 p-4 text-sm">
        <div><label htmlFor="file" className="mb-1 block font-semibold">Import products (CSV)</label><input id="file" name="file" type="file" accept=".csv,text/csv" className="text-sm" />
          <p className="mt-1 text-xs text-ink/60">Columns: name, sku, category (slug), regularPrice; optional brand (slug), salePrice, stock, status, prescriptionRequired. Existing SKUs are updated.</p></div>
        <button className="btn-outline"><Upload className="h-4 w-4" aria-hidden />Import</button></form>}
    </div>
  );
}
