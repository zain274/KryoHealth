import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { BrandForm } from "@/components/admin/brand-form";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Edit brand" };
export const dynamic = "force-dynamic";
export default async function EditBrand({ params }: { params: { id: string } }) {
  await requirePermission("brands.manage");
  const b = await prisma.brand.findFirst({ where: { id: params.id, deletedAt: null } }); if (!b) notFound();
  const count = await prisma.product.count({ where: { brandId: b.id, deletedAt: null } });
  return <div className="max-w-2xl"><PageHeader title={b.name}><Link href={`/admin/products?brand=${b.slug}`} className="btn-outline">View products</Link><Link href="/admin/brands" className="btn-outline">Back</Link></PageHeader><BrandForm b={b} productCount={count} /></div>;
}
