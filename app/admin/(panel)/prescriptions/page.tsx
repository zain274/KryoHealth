import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { Banner, PageHeader, Pager, Pill, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Prescriptions" };
export const dynamic = "force-dynamic";
export default async function Prescriptions({ searchParams: sp }: { searchParams: Record<string, string | undefined> }) {
  await requirePermission("prescriptions.verify"); const page = Math.max(1, Number(sp.page) || 1), per = 20;
  const status = ["PENDING", "APPROVED", "REJECTED"].includes(sp.status ?? "") ? (sp.status as "PENDING") : undefined; const where = status ? { status } : {};
  const [total, rows] = await Promise.all([prisma.prescription.count({ where }), prisma.prescription.findMany({ where, orderBy: [{ status: "asc" }, { createdAt: "asc" }], skip: (page - 1) * per, take: per, include: { user: { select: { name: true, email: true } }, verifiedBy: { select: { name: true } } } })]);
  return (
    <div><PageHeader title="Prescriptions" sub="Oldest pending first. Documents are private and every staff view is logged." /><Banner msg={sp.msg} kind={sp.kind} />
      <form className="mb-4 flex gap-2"><select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="min-h-[44px] rounded-xl border border-line px-2 text-sm"><option value="">All</option><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select><button className="btn-primary">Filter</button></form>
      <Table><thead><tr><th className={th}>Customer</th><th className={th}>Uploaded</th><th className={th}>Status</th><th className={th}>Reviewed by</th><th className={th}>Open</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((r) => <tr key={r.id}><td className={td}>{r.user.name}<span className="block text-xs text-ink/50">{r.user.email}</span></td><td className={td}>{r.createdAt.toLocaleString("en-GB")}</td>
          <td className={td}><Pill tone={r.status === "APPROVED" ? "green" : r.status === "PENDING" ? "amber" : "red"}>{r.status.toLowerCase()}</Pill></td><td className={td}>{r.verifiedBy?.name ?? "—"}</td><td className={td}><Link href={`/admin/prescriptions/${r.id}`} className="font-semibold text-secondary">Review</Link></td></tr>)}
          {!rows.length && <tr><td className={td} colSpan={5}>No prescriptions.</td></tr>}</tbody></Table>
      <Pager page={page} pages={Math.max(1, Math.ceil(total / per))} href={(n) => `/admin/prescriptions?${new URLSearchParams({ ...(sp.status ? { status: sp.status } : {}), page: String(n) })}`} /></div>
  );
}
