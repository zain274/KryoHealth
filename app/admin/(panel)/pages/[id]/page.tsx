import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { PageForm } from "@/components/admin/content-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Edit page" };
export const dynamic = "force-dynamic";
export default async function EditPage({ params }: { params: { id: string } }) {
  await requirePermission("pages.manage"); const p = await prisma.page.findFirst({ where: { id: params.id, deletedAt: null } }); if (!p) notFound();
  return <div className="max-w-3xl"><PageHeader title={p.title}><Link href="/admin/pages" className="btn-outline">Back</Link></PageHeader><PageForm p={p} /></div>;
}
