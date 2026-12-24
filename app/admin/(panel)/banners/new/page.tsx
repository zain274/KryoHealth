import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { BannerForm } from "@/components/admin/content-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Add banner" };
export default async function NewBanner() { await requirePermission("banners.manage"); return <div className="max-w-2xl"><PageHeader title="Add banner"><Link href="/admin/banners" className="btn-outline">Back</Link></PageHeader><BannerForm /></div>; }
