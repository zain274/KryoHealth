import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { DeleteZone, MethodRow, ZoneForm } from "@/components/admin/ops-forms";
import { Banner, PageHeader } from "@/components/admin/ui";
export const metadata = { title: "Shipping zone" };
export const dynamic = "force-dynamic";
export default async function Zone({ params, searchParams: sp }: { params: { id: string }; searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("shipping.manage"); const z = await prisma.shippingZone.findUnique({ where: { id: params.id }, include: { methods: { orderBy: { charge: "asc" } } } }); if (!z) notFound();
  return (
    <div className="max-w-4xl space-y-5"><PageHeader title={z.name}><Link href="/admin/shipping" className="btn-outline">Back</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} /><ZoneForm z={z} />
      <section className="space-y-3"><h2 className="text-lg">Shipping methods</h2>{z.methods.map((m) => <MethodRow key={m.id} m={m} zoneId={z.id} />)}<h3 className="pt-2 text-base">Add a method</h3><MethodRow zoneId={z.id} /></section><DeleteZone id={z.id} /></div>
  );
}
