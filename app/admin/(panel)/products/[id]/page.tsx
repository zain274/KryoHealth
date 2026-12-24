import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { ProductForm } from "@/components/admin/product-form";
import { Banner, PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Edit product" };
export const dynamic = "force-dynamic";
export default async function EditProduct({ params, searchParams }: { params: { id: string }; searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("products.update");
  const p = await prisma.product.findFirst({ where: { id: params.id, deletedAt: null }, include: { images: { orderBy: { sortOrder: "asc" } }, specifications: { orderBy: { sortOrder: "asc" } }, inventory: true } });
  if (!p) notFound();
  return <div className="max-w-4xl"><PageHeader title={p.name} sub={`SKU ${p.sku}`}><Link href={`/product/${p.slug}`} target="_blank" className="btn-outline">View on store ↗</Link><Link href="/admin/products" className="btn-outline">Back</Link></PageHeader>
    <Banner msg={searchParams.msg} kind={searchParams.kind} /><ProductForm p={p} /></div>;
}
