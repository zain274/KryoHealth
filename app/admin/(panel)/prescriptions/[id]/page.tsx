import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { linkPrescriptionAction, reviewPrescriptionAction } from "@/app/actions/admin-people";
import { Banner, PageHeader, Pill } from "@/components/admin/ui";
export const metadata = { title: "Review prescription" };
export const dynamic = "force-dynamic";
export default async function PrescriptionPage({ params, searchParams: sp }: { params: { id: string }; searchParams: { msg?: string; kind?: string } }) {
  await requirePermission("prescriptions.verify");
  const rx = await prisma.prescription.findUnique({ where: { id: params.id }, include: { user: { select: { id: true, name: true, email: true, phone: true } }, verifiedBy: { select: { name: true } } } }); if (!rx) notFound();
  const [history, orders] = await Promise.all([prisma.prescription.findMany({ where: { userId: rx.userId, id: { not: rx.id } }, orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.order.findMany({ where: { userId: rx.userId, status: { notIn: ["CANCELLED", "REFUNDED"] } }, orderBy: { createdAt: "desc" }, take: 15, select: { id: true, orderNumber: true, prescriptionId: true } })]);
  const src = `/api/prescriptions/${rx.id}/file`, pdf = rx.fileType === "application/pdf";
  return (
    <div className="max-w-4xl space-y-5"><PageHeader title="Prescription review" sub={`${rx.user.name} · ${rx.user.email}${rx.user.phone ? ` · ${rx.user.phone}` : ""}`}><Pill tone={rx.status === "APPROVED" ? "green" : rx.status === "PENDING" ? "amber" : "red"}>{rx.status.toLowerCase()}</Pill><Link href="/admin/prescriptions" className="btn-outline">Back</Link></PageHeader><Banner msg={sp.msg} kind={sp.kind} />
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <section className="card p-3">{pdf ? <a href={src} target="_blank" rel="noopener noreferrer" className="btn-primary">Open PDF in a new tab</a> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt="Uploaded prescription" className="mx-auto max-h-[75vh] w-auto rounded-lg" />}
          {rx.notes && rx.status === "PENDING" && <p className="mt-3 rounded-lg bg-surface p-2 text-sm">Customer note: {rx.notes}</p>}</section>
        <aside className="space-y-4 text-sm">
          {rx.status === "PENDING" ? <form action={reviewPrescriptionAction} className="card space-y-3 p-4"><input type="hidden" name="id" value={rx.id} /><h2 className="text-base">Verification</h2>
            <label className="block font-medium">Notes<textarea name="notes" rows={3} maxLength={1000} className="mt-1 w-full rounded-xl border border-line p-2" placeholder="Required when rejecting" /></label>
            <div className="flex gap-2"><button name="decision" value="approve" className="btn-primary flex-1">Approve</button><button name="decision" value="reject" className="btn flex-1 bg-red-600 text-white hover:bg-red-700">Reject</button></div></form>
            : <section className="card space-y-1 p-4"><h2 className="text-base">Decision</h2><p>By {rx.verifiedBy?.name ?? "—"} on {rx.verifiedAt?.toLocaleString("en-GB")}</p>{rx.notes && <p className="rounded-lg bg-surface p-2">{rx.notes}</p>}</section>}
          {rx.status === "APPROVED" && orders.length > 0 && <form action={linkPrescriptionAction} className="card space-y-2 p-4"><input type="hidden" name="id" value={rx.id} /><h2 className="text-base">Link to an order</h2>
            <select name="orderId" aria-label="Order" className="min-h-[44px] w-full rounded-xl border border-line px-2">{orders.map((o) => <option key={o.id} value={o.id}>{o.orderNumber}{o.prescriptionId === rx.id ? " (linked)" : ""}</option>)}</select><button className="btn-outline w-full">Link</button></form>}
          <section className="card p-4"><h2 className="mb-2 text-base">Customer history</h2>{history.length ? <ul className="space-y-1">{history.map((h) => <li key={h.id} className="flex justify-between"><Link href={`/admin/prescriptions/${h.id}`} className="text-secondary">{h.createdAt.toLocaleDateString("en-GB")}</Link><span>{h.status.toLowerCase()}</span></li>)}</ul> : <p className="text-ink/60">No other prescriptions.</p>}</section>
        </aside></div></div>
  );
}
