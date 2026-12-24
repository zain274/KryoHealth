import Link from "next/link";
import { ArrowDown, ArrowUp, Pencil, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { moveCategoryAction } from "@/app/actions/admin-catalog";
import { Banner, PageHeader, Pill, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Categories" };
export const dynamic = "force-dynamic";
export default async function Categories({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("categories.manage");
  const [all, counts] = await Promise.all([prisma.category.findMany({ where: { deletedAt: null }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }), prisma.product.groupBy({ by: ["categoryId"], where: { deletedAt: null }, _count: { _all: true } })]);
  const n = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  const tree = all.filter((c) => !c.parentId).flatMap((p) => [{ c: p, depth: 0 }, ...all.filter((x) => x.parentId === p.id).map((x) => ({ c: x, depth: 1 }))]);
  return (
    <div><PageHeader title="Categories" sub="Reorder with the arrows. Deleting a category that has products requires moving them."><Link href="/admin/categories/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Add category</Link></PageHeader>
      <Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>Name</th><th className={th}>Slug</th><th className={th}>Products</th><th className={th}>Status</th><th className={th}>Order</th><th className={th}>Edit</th></tr></thead>
        <tbody className="divide-y divide-line">{tree.map(({ c, depth }) => (
          <tr key={c.id}><td className={`${td} font-semibold text-primary`} style={{ paddingLeft: depth ? 32 : undefined }}>{depth ? "↳ " : ""}{c.name}</td><td className={td}>{c.slug}</td><td className={td}>{n.get(c.id) ?? 0}</td>
            <td className={td}><Pill tone={c.isActive ? "green" : "gray"}>{c.isActive ? "active" : "hidden"}</Pill></td>
            <td className={td}><div className="flex"><form action={moveCategoryAction.bind(null, c.id, "up")}><button aria-label={`Move ${c.name} up`} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-surface"><ArrowUp className="h-4 w-4" /></button></form>
              <form action={moveCategoryAction.bind(null, c.id, "down")}><button aria-label={`Move ${c.name} down`} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-surface"><ArrowDown className="h-4 w-4" /></button></form></div></td>
            <td className={td}><Link href={`/admin/categories/${c.id}`} aria-label={`Edit ${c.name}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Pencil className="h-4 w-4" /></Link></td></tr>))}
          {!tree.length && <tr><td className={td} colSpan={6}>No categories yet.</td></tr>}</tbody></Table></div>
  );
}
