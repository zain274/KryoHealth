import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { PageForm } from "@/components/admin/content-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Add page" };
export default async function NewPage() { await requirePermission("pages.manage"); return <div className="max-w-3xl"><PageHeader title="Add page"><Link href="/admin/pages" className="btn-outline">Back</Link></PageHeader><PageForm /></div>; }
