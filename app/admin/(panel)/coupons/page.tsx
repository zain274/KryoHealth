import Link from "next/link";
import { Pencil, Plus, Power, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { deleteCouponAction, toggleCouponAction } from "@/app/actions/admin-commerce";
import { ConfirmButton } from "@/components/admin/confirm";
import { Banner, PageHeader, Pill, Table, td, th } from "@/components/admin/ui";
import { money } from "@/lib/utils";
export const metadata = { title: "Coupons" };
export const dynamic = "force-dynamic";
export default async function Coupons({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("coupons.manage");
  const rows = await prisma.coupon.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" } }); const now = new Date();
  return (
    <div><PageHeader title="Coupons"><Link href="/admin/coupons/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Add coupon</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>Code</th><th className={th}>Discount</th><th className={th}>Validity</th><th className={th}>Used</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((c) => { const expired = c.expiresAt && c.expiresAt < now; return (
          <tr key={c.id}><td className={td}><Link href={`/admin/coupons/${c.id}`} className="font-semibold text-primary hover:underline">{c.code}</Link><span className="block text-xs text-ink/50">{c.description}</span></td>
            <td className={td}>{c.type === "PERCENTAGE" ? `${Number(c.value)}%` : c.type === "FIXED" ? money(Number(c.value)) : "Free shipping"}{c.minOrderAmount && <span className="block text-xs text-ink/50">min {money(Number(c.minOrderAmount))}</span>}</td>
            <td className={td}>{c.startsAt ? c.startsAt.toLocaleDateString("en-GB") : "Now"} → {c.expiresAt ? c.expiresAt.toLocaleDateString("en-GB") : "No expiry"}</td><td className={td}>{c.usedCount}{c.usageLimit != null && ` / ${c.usageLimit}`}</td>
            <td className={td}><Pill tone={expired ? "red" : c.isActive ? "green" : "gray"}>{expired ? "expired" : c.isActive ? "active" : "inactive"}</Pill></td>
            <td className={td}><div className="flex"><Link href={`/admin/coupons/${c.id}`} aria-label={`Edit ${c.code}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Pencil className="h-4 w-4" /></Link>
              <form action={toggleCouponAction.bind(null, c.id)}><button aria-label={c.isActive ? `Deactivate ${c.code}` : `Activate ${c.code}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Power className="h-4 w-4" /></button></form>
              <form action={deleteCouponAction.bind(null, c.id)}><ConfirmButton message={`Delete coupon ${c.code}?`} className="grid h-11 w-11 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /><span className="sr-only">Delete {c.code}</span></ConfirmButton></form></div></td></tr>); })}
          {!rows.length && <tr><td className={td} colSpan={6}>No coupons yet.</td></tr>}</tbody></Table></div>
  );
}
