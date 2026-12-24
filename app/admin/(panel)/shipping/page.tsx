import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { Banner, PageHeader, Pill, Table, td, th } from "@/components/admin/ui";
import { money } from "@/lib/utils";
export const metadata = { title: "Shipping" };
export const dynamic = "force-dynamic";
const arr = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);
export default async function Shipping({ searchParams: sp }: { searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("shipping.manage"); const zones = await prisma.shippingZone.findMany({ orderBy: { name: "asc" }, include: { methods: true } });
  return (
    <div><PageHeader title="Shipping" sub="At checkout the best-matching zone wins: city, then province, then the default zone."><Link href="/admin/shipping/new" className="btn-primary"><Plus className="h-4 w-4" aria-hidden />Add zone</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <Table><thead><tr><th className={th}>Zone</th><th className={th}>Coverage</th><th className={th}>Methods</th><th className={th}>Status</th></tr></thead>
        <tbody className="divide-y divide-line">{zones.map((z) => <tr key={z.id}><td className={td}><Link href={`/admin/shipping/${z.id}`} className="font-semibold text-primary hover:underline">{z.name}</Link></td>
          <td className={td}>{[...arr(z.cities).map((c) => `${c} (city)`), ...arr(z.provinces)].join(", ") || "Default (everywhere else)"}</td>
          <td className={td}>{z.methods.map((m) => <span key={m.id} className="block">{m.name}: {money(Number(m.charge))}{m.freeThreshold != null && ` · free above ${money(Number(m.freeThreshold))}`}{m.estimatedDaysMin != null && ` · ${m.estimatedDaysMin}-${m.estimatedDaysMax ?? m.estimatedDaysMin} days`}{!m.isActive && " (off)"}</span>)}{!z.methods.length && "—"}</td>
          <td className={td}><Pill tone={z.isActive ? "green" : "gray"}>{z.isActive ? "active" : "inactive"}</Pill></td></tr>)}{!zones.length && <tr><td className={td} colSpan={4}>No zones: orders ship free until you add one.</td></tr>}</tbody></Table></div>
  );
}
