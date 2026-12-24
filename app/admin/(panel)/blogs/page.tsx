import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { addBlogCategoryAction, deleteBlogAction, deleteBlogCategoryAction } from "@/app/actions/admin-content";
import { ConfirmButton } from "@/components/admin/confirm";
import { Banner, PageHeader, Pill, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Blog" };
export const dynamic = "force-dynamic";
export default async function Blogs({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("blogs.manage");
  const [posts, cats] = await Promise.all([prisma.blog.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, include: { category: true } }), prisma.blogCategory.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { blogs: true } } } })]);
  return (
    <div className="space-y-6"><PageHeader title="Blog"><Link href="/admin/blogs/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />New post</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>Title</th><th className={th}>Category</th><th className={th}>Status</th><th className={th}>Date</th><th className={th}>Actions</th></tr></thead>
        <tbody className="divide-y divide-line">{posts.map((b) => <tr key={b.id}><td className={`${td} font-semibold text-primary`}>{b.title}</td><td className={td}>{b.category?.name ?? "—"}</td><td className={td}><Pill tone={b.status === "PUBLISHED" ? "green" : "amber"}>{b.status.toLowerCase()}</Pill></td><td className={td}>{(b.publishedAt ?? b.createdAt).toLocaleDateString("en-GB")}</td>
          <td className={td}><div className="flex"><Link href={`/admin/blogs/${b.id}`} aria-label={`Edit ${b.title}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Pencil className="h-4 w-4" /></Link>
            <form action={deleteBlogAction.bind(null, b.id)}><ConfirmButton message={`Delete “${b.title}”?`} className="grid h-11 w-11 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /><span className="sr-only">Delete {b.title}</span></ConfirmButton></form></div></td></tr>)}
          {!posts.length && <tr><td className={td} colSpan={5}>No posts yet.</td></tr>}</tbody></Table>
      <section className="card p-5"><h2 className="mb-3 text-lg">Categories</h2>
        <ul className="mb-3 flex flex-wrap gap-2">{cats.map((c) => <li key={c.id} className="flex items-center gap-1 rounded-full bg-surface pl-3 text-sm">{c.name} ({c._count.blogs})<form action={deleteBlogCategoryAction.bind(null, c.id)}><ConfirmButton message={`Delete category “${c.name}”? Its posts keep existing without a category.`} className="grid h-9 w-9 place-items-center rounded-full text-red-600">×<span className="sr-only">Delete {c.name}</span></ConfirmButton></form></li>)}{!cats.length && <li className="text-sm text-ink/60">None yet.</li>}</ul>
        <form action={addBlogCategoryAction} className="flex gap-2"><label htmlFor="bc" className="sr-only">New category</label><input id="bc" name="name" required minLength={2} maxLength={80} placeholder="New category" className="min-h-[44px] flex-1 rounded-xl border border-line px-3 text-sm sm:max-w-xs" /><button className="btn-outline">Add</button></form></section></div>
  );
}
