import Link from "next/link";
import Image from "next/image";
import { Pencil, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { Banner, PageHeader, Pill, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Brands" };
export const dynamic = "force-dynamic";
export default async function Brands({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("brands.manage");
  const [brands, counts] = await Promise.all([prisma.brand.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }), prisma.product.groupBy({ by: ["brandId"], where: { deletedAt: null }, _count: { _all: true } })]);
  const n = new Map(counts.map((c) => [c.brandId, c._count._all]));
  return (
    <div><PageHeader title="Brands"><Link href="/admin/brands/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Add brand</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>Brand</th><th className={th}>Products</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
        <tbody className="divide-y divide-line">{brands.map((b) => (
          <tr key={b.id}><td className={td}><div className="flex items-center gap-3">{b.logoUrl ? <Image src={b.logoUrl} alt="" width={36} height={36} className="h-9 w-9 rounded-lg border border-line object-contain" /> : <span className="grid h-9 w-9 place-items-center rounded-lg bg-surface text-xs font-bold text-primary">{b.name[0]}</span>}<span className="font-semibold text-primary">{b.name}</span></div></td>
            <td className={td}><Link href={`/admin/products?brand=${b.slug}`} className="text-secondary hover:underline">{n.get(b.id) ?? 0} products</Link></td><td className={td}><Pill tone={b.isActive ? "green" : "gray"}>{b.isActive ? "active" : "inactive"}</Pill></td>
            <td className={td}><Link href={`/admin/brands/${b.id}`} aria-label={`Edit ${b.name}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Pencil className="h-4 w-4" /></Link></td></tr>))}
          {!brands.length && <tr><td className={td} colSpan={4}>No brands yet.</td></tr>}</tbody></Table></div>
  );
}
