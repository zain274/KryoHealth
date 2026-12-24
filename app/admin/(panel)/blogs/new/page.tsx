import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { BlogForm } from "@/components/admin/content-forms";
import { PageHeader } from "@/components/admin/ui";
export const metadata = { title: "New post" };
export default async function NewPost() { await requirePermission("blogs.manage"); return <div className="max-w-3xl"><PageHeader title="New post"><Link href="/admin/blogs" className="btn-outline">Back</Link></PageHeader><BlogForm /></div>; }
