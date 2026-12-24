import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { markNotificationsRead } from "@/app/actions/store";
export const metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";
export default async function Notifications() {
  const u = await requireUser("/account/notifications");
  const list = await prisma.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <div className="space-y-4"><div className="flex items-center justify-between"><h1 className="text-2xl">Notifications</h1>{list.some((n) => !n.isRead) && <form action={markNotificationsRead}><button className="btn-outline !min-h-[40px]">Mark all read</button></form>}</div>
      {!list.length && <p className="card p-6 text-sm">Nothing here yet.</p>}
      <ul className="space-y-2">{list.map((n) => <li key={n.id} className={`card p-4 text-sm ${n.isRead ? "" : "border-secondary"}`}><p className="font-semibold text-primary">{n.link ? <Link href={n.link}>{n.title}</Link> : n.title}</p>{n.body && <p className="text-ink/70">{n.body}</p>}<p className="text-xs text-ink/50">{n.createdAt.toLocaleString("en-GB")}</p></li>)}</ul></div>
  );
}
