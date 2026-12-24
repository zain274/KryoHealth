import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { CouponForm } from "@/components/admin/coupon-form";
import { PageHeader, Table, td, th } from "@/components/admin/ui";
import { money } from "@/lib/utils";
export const metadata = { title: "Edit coupon" };
export const dynamic = "force-dynamic";
export default async function EditCoupon({ params }: { params: { id: string } }) {
  await requirePermission("coupons.manage");
  const c = await prisma.coupon.findFirst({ where: { id: params.id, deletedAt: null } }); if (!c) notFound();
  const [usages, agg, uniq] = await Promise.all([prisma.couponUsage.findMany({ where: { couponId: c.id }, orderBy: { createdAt: "desc" }, take: 25, include: { user: { select: { name: true, email: true } }, order: { select: { id: true, orderNumber: true, grandTotal: true } } } }),
    prisma.couponUsage.aggregate({ where: { couponId: c.id }, _sum: { discount: true }, _count: { _all: true } }), prisma.couponUsage.groupBy({ by: ["userId"], where: { couponId: c.id } })]);
  return (
    <div className="max-w-3xl space-y-6"><PageHeader title={c.code}><Link href="/admin/coupons" className="btn-outline">Back</Link></PageHeader>
      <div className="grid grid-cols-3 gap-3">{[["Times used", agg._count._all], ["Total discount given", money(Number(agg._sum.discount ?? 0))], ["Unique customers", uniq.length]].map(([l, v]) => <div key={l as string} className="card p-4"><p className="text-xs text-ink/60">{l}</p><p className="text-xl font-bold text-primary">{v}</p></div>)}</div>
      <CouponForm c={c} />
      <section><h2 className="mb-2 text-lg">Recent usage</h2><Table><thead><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Discount</th><th className={th}>Date</th></tr></thead>
        <tbody className="divide-y divide-line">{usages.map((u) => <tr key={u.id}><td className={td}><Link href={`/admin/orders/${u.order.id}`} className="text-secondary">{u.order.orderNumber}</Link></td><td className={td}>{u.user?.name}<span className="block text-xs text-ink/50">{u.user?.email}</span></td><td className={td}>{money(Number(u.discount))}</td><td className={td}>{u.createdAt.toLocaleDateString("en-GB")}</td></tr>)}{!usages.length && <tr><td className={td} colSpan={4}>Not used yet.</td></tr>}</tbody></Table></section></div>
  );
}
