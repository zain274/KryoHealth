import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { BlogForm } from "@/components/admin/content-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Edit post" };
export const dynamic = "force-dynamic";
export default async function EditPost({ params }: { params: { id: string } }) {
  await requirePermission("blogs.manage"); const b = await prisma.blog.findFirst({ where: { id: params.id, deletedAt: null }, include: { tags: true } }); if (!b) notFound();
  return <div className="max-w-3xl"><PageHeader title={b.title}>{b.status === "PUBLISHED" && <Link href={`/blog/${b.slug}`} target="_blank" className="btn-outline">View ↗</Link>}<Link href="/admin/blogs" className="btn-outline">Back</Link></PageHeader><BlogForm b={b} /></div>;
}
