import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { Banner, PageHeader, Table, td, th } from "@/components/admin/ui";
import { money } from "@/lib/utils";
export const metadata = { title: "Purchases" };
export const dynamic = "force-dynamic";
export default async function Purchases({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("suppliers.manage"); const rows = await prisma.purchase.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { supplier: true, _count: { select: { items: true } } } });
  return (
    <div><PageHeader title="Purchases" sub="Receiving a purchase adds stock and records a stock movement."><Link href="/admin/purchases/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />New purchase</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>PO</th><th className={th}>Supplier</th><th className={th}>Date</th><th className={th}>Items</th><th className={th}>Total</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((p) => <tr key={p.id}><td className={`${td} font-semibold`}>{p.purchaseNumber}</td><td className={td}>{p.supplier.name}</td><td className={td}>{p.createdAt.toLocaleDateString("en-GB")}</td><td className={td}>{p._count.items}</td><td className={td}>{money(Number(p.total))}</td></tr>)}{!rows.length && <tr><td className={td} colSpan={5}>No purchases yet.</td></tr>}</tbody></Table></div>
  );
}
