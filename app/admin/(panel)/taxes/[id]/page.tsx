import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { TaxForm } from "@/components/admin/ops-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Edit tax rate" };
export const dynamic = "force-dynamic";
export default async function EditTax({ params }: { params: { id: string } }) {
  await requirePermission("taxes.manage"); const t = await prisma.taxRate.findUnique({ where: { id: params.id } }); if (!t) notFound();
  return <div className="max-w-2xl"><PageHeader title={t.name}><Link href="/admin/taxes" className="btn-outline">Back</Link></PageHeader><TaxForm t={t} /></div>;
}
