import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { CategoryForm } from "@/components/admin/category-form";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Add category" };
export default async function NewCategory() { await requirePermission("categories.manage"); return <div className="max-w-2xl"><PageHeader title="Add category"><Link href="/admin/categories" className="btn-outline">Back</Link></PageHeader><CategoryForm /></div>; }
