import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { SupplierForm } from "@/components/admin/ops-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Add supplier" };
export default async function NewSupplier() { await requirePermission("suppliers.manage"); return <div className="max-w-2xl"><PageHeader title="Add supplier"><Link href="/admin/suppliers" className="btn-outline">Back</Link></PageHeader><SupplierForm /></div>; }
