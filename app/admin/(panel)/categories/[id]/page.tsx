import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { CategoryForm } from "@/components/admin/category-form";
import { Banner, PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Edit category" };
export const dynamic = "force-dynamic";
export default async function EditCategory({ params, searchParams }: { params: { id: string }; searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("categories.manage");
  const c = await prisma.category.findFirst({ where: { id: params.id, deletedAt: null } }); if (!c) notFound();
  return <div className="max-w-2xl"><PageHeader title={c.name}><Link href={`/admin/products?category=${c.id}`} className="btn-outline">View products</Link><Link href="/admin/categories" className="btn-outline">Back</Link></PageHeader><Banner msg={searchParams.msg} kind={searchParams.kind} /><CategoryForm c={c} /></div>;
}
