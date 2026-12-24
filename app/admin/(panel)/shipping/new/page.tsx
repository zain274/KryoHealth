import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { ZoneForm } from "@/components/admin/ops-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Add shipping zone" };
export default async function NewZone() { await requirePermission("shipping.manage"); return <div className="max-w-2xl"><PageHeader title="Add shipping zone"><Link href="/admin/shipping" className="btn-outline">Back</Link></PageHeader><ZoneForm /></div>; }
