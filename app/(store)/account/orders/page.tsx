import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { money } from "@/lib/utils";
export const metadata = { title: "My orders" };
export const dynamic = "force-dynamic";
export default async function Orders() {
  const u = await requireUser("/account/orders");
  const orders = await prisma.order.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 50, include: { items: true, payments: true } });
  return (
    <div className="space-y-4"><h1 className="text-2xl">My Orders</h1>
      {!orders.length && <p className="card p-6 text-sm">You haven&apos;t placed any orders yet.</p>}
      {orders.map((o) => (
        <details key={o.id} className="card p-4"><summary className="flex min-h-[44px] cursor-pointer flex-wrap items-center justify-between gap-2 text-sm"><span className="font-semibold text-primary">{o.orderNumber}</span><span>{money(Number(o.grandTotal))}</span>
          <span className="rounded-full bg-surface px-2 py-0.5 text-xs">{o.status.replace(/_/g, " ")}</span><span className="text-ink/60">{o.createdAt.toLocaleDateString("en-GB")}</span></summary>
          <ul className="mt-3 divide-y divide-line border-t border-line text-sm">{o.items.map((i) => <li key={i.id} className="flex justify-between py-2"><span>{i.name} × {i.quantity}</span><span>{money(Number(i.lineTotal))}</span></li>)}</ul>
          <p className="mt-2 text-xs text-ink/60">Payment: {o.payments[0]?.method.replace("_", " ").toLowerCase()} · {o.payments[0]?.status.toLowerCase()} · Ship to {o.addressLine}, {o.city}</p></details>))}</div>
  );
}
