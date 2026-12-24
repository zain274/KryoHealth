import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { Banner, PageHeader, Pill, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Suppliers" };
export const dynamic = "force-dynamic";
export default async function Suppliers({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("suppliers.manage"); const rows = await prisma.supplier.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, include: { _count: { select: { purchases: true } } } });
  return (
    <div><PageHeader title="Suppliers"><Link href="/admin/purchases" className="btn-outline">Purchases</Link><Link href="/admin/suppliers/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Add supplier</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>Supplier</th><th className={th}>Contact</th><th className={th}>Purchases</th><th className={th}>Status</th><th className={th}>Edit</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((s) => <tr key={s.id}><td className={`${td} font-semibold text-primary`}>{s.name}</td><td className={td}>{[s.contact, s.phone, s.email].filter(Boolean).join(" · ") || "—"}</td><td className={td}>{s._count.purchases}</td><td className={td}><Pill tone={s.isActive ? "green" : "gray"}>{s.isActive ? "active" : "inactive"}</Pill></td>
          <td className={td}><Link href={`/admin/suppliers/${s.id}`} aria-label={`Edit ${s.name}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Pencil className="h-4 w-4" /></Link></td></tr>)}{!rows.length && <tr><td className={td} colSpan={5}>No suppliers yet.</td></tr>}</tbody></Table></div>
  );
}
