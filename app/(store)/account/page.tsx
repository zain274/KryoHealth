import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { money } from "@/lib/utils";
export const metadata = { title: "My account" };
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const u = await requireUser("/account");
  const [total, pending, wish, rx, recent] = await Promise.all([
    prisma.order.count({ where: { userId: u.id } }), prisma.order.count({ where: { userId: u.id, status: { in: ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"] } } }),
    prisma.wishlistItem.count({ where: { wishlist: { userId: u.id } } }), prisma.prescription.count({ where: { userId: u.id } }),
    prisma.order.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 5 })]);
  const stats = [["Total Orders", total], ["Pending Orders", pending], ["Wishlist", wish], ["Prescriptions", rx]] as const;
  return (
    <div className="space-y-5"><div><h1 className="text-2xl">Welcome, {u.name}</h1><p className="text-sm text-ink/70">Manage your account activity</p></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{stats.map(([l, v]) => <div key={l} className="card p-4"><p className="text-xs text-ink/60">{l}</p><p className="text-2xl font-bold text-primary">{v}</p></div>)}</div>
      <div className="card p-5"><div className="mb-3 flex justify-between"><h2 className="text-lg">Recent Orders</h2><Link href="/account/orders" className="text-sm font-semibold text-secondary">View All</Link></div>
        {recent.length ? <ul className="divide-y divide-line text-sm">{recent.map((o) => <li key={o.id} className="flex flex-wrap justify-between gap-2 py-3"><span className="font-semibold">{o.orderNumber}</span><span>{money(Number(o.grandTotal))}</span><span className="rounded-full bg-surface px-2 py-0.5 text-xs">{o.status.replace(/_/g, " ")}</span><span className="text-ink/60">{o.createdAt.toLocaleDateString("en-GB")}</span></li>)}</ul> : <p className="text-sm text-ink/70">No orders yet.</p>}</div></div>
  );
}
