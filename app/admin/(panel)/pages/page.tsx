import Link from "next/link";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { deletePageAction, togglePageAction } from "@/app/actions/admin-content";
import { ConfirmButton } from "@/components/admin/confirm";
import { Banner, PageHeader, Pill, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Pages" };
export const dynamic = "force-dynamic";
export default async function Pages({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("pages.manage"); const rows = await prisma.page.findMany({ where: { deletedAt: null }, orderBy: { title: "asc" } });
  return (
    <div><PageHeader title="Pages" sub="About, FAQ, contact and policy content. Edit without touching code."><Link href="/admin/pages/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Add page</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>Title</th><th className={th}>Address</th><th className={th}>Status</th><th className={th}>Updated</th><th className={th}>Actions</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((p) => <tr key={p.id}><td className={`${td} font-semibold text-primary`}>{p.title}</td><td className={td}>/{p.slug}</td><td className={td}><Pill tone={p.status === "PUBLISHED" ? "green" : "amber"}>{p.status.toLowerCase()}</Pill></td><td className={td}>{p.updatedAt.toLocaleDateString("en-GB")}</td>
          <td className={td}><div className="flex"><Link href={`/admin/pages/${p.id}`} aria-label={`Edit ${p.title}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Pencil className="h-4 w-4" /></Link>
            {p.status === "PUBLISHED" && <Link href={`/${p.slug}`} target="_blank" aria-label={`View ${p.title}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Eye className="h-4 w-4" /></Link>}
            <form action={togglePageAction.bind(null, p.id)}><button className="min-h-[44px] px-2 text-secondary">{p.status === "PUBLISHED" ? "Unpublish" : "Publish"}</button></form>
            <form action={deletePageAction.bind(null, p.id)}><ConfirmButton message={`Delete “${p.title}”?`} className="grid h-11 w-11 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /><span className="sr-only">Delete {p.title}</span></ConfirmButton></form></div></td></tr>)}
          {!rows.length && <tr><td className={td} colSpan={5}>No pages.</td></tr>}</tbody></Table></div>
  );
}
