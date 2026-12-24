import Link from "next/link";
import { Pencil, Plus, Power } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { toggleBannerAction } from "@/app/actions/admin-content";
import { BannerThumb } from "@/components/admin/content-forms";
import { Banner, PageHeader, Pill, Table, td, th } from "@/components/admin/ui";
export const metadata = { title: "Banners" };
export const dynamic = "force-dynamic";
export default async function Banners({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("banners.manage"); const rows = await prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return (
    <div><PageHeader title="Banners" sub="The first active banner (lowest order) replaces the default homepage hero."><Link href="/admin/banners/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Add banner</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>Banner</th><th className={th}>Order</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
        <tbody className="divide-y divide-line">{rows.map((b) => <tr key={b.id}><td className={td}><div className="flex items-center gap-3"><BannerThumb url={b.imageUrl} alt={b.heading} /><span className="font-semibold text-primary">{b.heading}</span></div></td><td className={td}>{b.sortOrder}</td><td className={td}><Pill tone={b.isActive ? "green" : "gray"}>{b.isActive ? "active" : "inactive"}</Pill></td>
          <td className={td}><div className="flex"><Link href={`/admin/banners/${b.id}`} aria-label={`Edit ${b.heading}`} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Pencil className="h-4 w-4" /></Link>
            <form action={toggleBannerAction.bind(null, b.id)}><button aria-label={b.isActive ? "Deactivate" : "Activate"} className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-surface"><Power className="h-4 w-4" /></button></form></div></td></tr>)}
          {!rows.length && <tr><td className={td} colSpan={4}>No banners. The default hero is shown.</td></tr>}</tbody></Table></div>
  );
}
