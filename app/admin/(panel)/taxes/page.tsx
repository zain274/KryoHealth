import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { deleteTaxAction } from "@/app/actions/admin-ops";
import { ConfirmButton } from "@/components/admin/confirm";
import { Banner, PageHeader, Pill, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Taxes" };
export const dynamic = "force-dynamic";
export default async function Taxes({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("taxes.manage"); const rows = await prisma.taxRate.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <div><PageHeader title="Taxes" sub="Assign a rate to each product in its edit form. Tax is calculated on the discounted price."><Link href="/admin/taxes/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Add tax rate</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>Name</th><th className={th}>Class</th><th className={th}>Rate</th><th className={th}>Region</th><th className={th}>Products</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((t) => <tr key={t.id}><td className={`${td} font-semibold text-primary`}>{t.name}</td><td className={td}>{t.taxClass}</td><td className={td}>{Number(t.rate)}%</td><td className={td}>{t.region ?? "—"}</td><td className={td}>{t._count.products}</td><td className={td}><Pill tone={t.isActive ? "green" : "gray"}>{t.isActive ? "active" : "inactive"}</Pill></td>
          <td className={td}><div className="flex"><Link href={`/admin/taxes/${t.id}`} aria-label={`Edit ${t.name}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Pencil className="h-4 w-4" /></Link>
            <form action={deleteTaxAction.bind(null, t.id)}><ConfirmButton message={`Delete ${t.name}?`} className="grid h-11 w-11 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /><span className="sr-only">Delete {t.name}</span></ConfirmButton></form></div></td></tr>)}{!rows.length && <tr><td className={td} colSpan={7}>No tax rates.</td></tr>}</tbody></Table></div>
  );
}
