import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { TaxForm } from "@/components/admin/ops-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Add tax rate" };
export default async function NewTax() { await requirePermission("taxes.manage"); return <div className="max-w-2xl"><PageHeader title="Add tax rate"><Link href="/admin/taxes" className="btn-outline">Back</Link></PageHeader><TaxForm /></div>; }
