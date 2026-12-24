import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { BannerForm } from "@/components/admin/content-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Edit banner" };
export const dynamic = "force-dynamic";
export default async function EditBanner({ params }: { params: { id: string } }) {
  await requirePermission("banners.manage"); const b = await prisma.banner.findUnique({ where: { id: params.id } }); if (!b) notFound();
  return <div className="max-w-2xl"><PageHeader title={b.heading}><Link href="/admin/banners" className="btn-outline">Back</Link></PageHeader><BannerForm b={b} /></div>;
}
