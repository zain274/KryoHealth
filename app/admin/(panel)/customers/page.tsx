import Link from "next/link";
import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { Banner, PageHeader, Pager, Pill, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Customers" };
export const dynamic = "force-dynamic";
export default async function Customers({ searchParams: sp }: { searchParams: Record<string, string | undefined> }) {
  await requirePermission("customers.read"); const page = Math.max(1, Number(sp.page) || 1), per = 20;
  const where = { roleId: null, deletedAt: null, ...(sp.q ? { OR: [{ name: { contains: sp.q } }, { email: { contains: sp.q } }, { phone: { contains: sp.q } }] } : {}), ...(sp.status === "BLOCKED" ? { status: "BLOCKED" as const } : {}) };
  const [total, rows] = await Promise.all([prisma.user.count({ where }), prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * per, take: per, include: { _count: { select: { orders: true } } } })]);
  const href = (n: number) => `/admin/customers?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.status ? { status: sp.status } : {}), page: String(n) })}`;
  return (
    <div><PageHeader title="Customers" sub={`${total} customer${total !== 1 ? "s" : ""}`}><a href="/api/admin/customers/export" className="btn-outline"><Download className="h-4 w-4" aria-hidden />Export CSV</a></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <form className="mb-4 flex flex-wrap gap-2"><input name="q" defaultValue={sp.q} placeholder="Name, email or phone" aria-label="Search" className="min-h-[44px] min-w-[200px] flex-1 rounded-xl border border-line px-3 text-sm" />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="min-h-[44px] rounded-xl border border-line px-2 text-sm"><option value="">All</option><option value="BLOCKED">Blocked only</option></select><button className="btn-primary">Search</button></form>
      <Table><thead><tr><th className={th}>Customer</th><th className={th}>Phone</th><th className={th}>Orders</th><th className={th}>Joined</th><th className={th}>Status</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((c) => <tr key={c.id}><td className={td}><Link href={`/admin/customers/${c.id}`} className="font-semibold text-primary hover:underline">{c.name}</Link><span className="block text-xs text-ink/50">{c.email}</span></td><td className={td}>{c.phone ?? "—"}</td><td className={td}>{c._count.orders}</td><td className={td}>{c.createdAt.toLocaleDateString("en-GB")}</td><td className={td}><Pill tone={c.status === "ACTIVE" ? "green" : "red"}>{c.status.toLowerCase()}</Pill></td></tr>)}
          {!rows.length && <tr><td className={td} colSpan={5}>No customers found.</td></tr>}</tbody></Table>
      <Pager page={page} pages={Math.max(1, Math.ceil(total / per))} href={href} /></div>
  );
}
