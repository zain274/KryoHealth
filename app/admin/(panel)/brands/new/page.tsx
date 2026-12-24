import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { BrandForm } from "@/components/admin/brand-form";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Add brand" };
export default async function NewBrand() { await requirePermission("brands.manage"); return <div className="max-w-2xl"><PageHeader title="Add brand"><Link href="/admin/brands" className="btn-outline">Back</Link></PageHeader><BrandForm /></div>; }
