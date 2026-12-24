import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth/auth-form";
import { uploadPrescription } from "@/app/actions/prescription";
export const metadata = { title: "Prescriptions" };
export const dynamic = "force-dynamic";
export default async function Prescriptions() {
  const u = await requireUser("/account/prescriptions");
  const list = await prisma.prescription.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, select: { id: true, status: true, notes: true, createdAt: true, fileType: true } });
  return (
    <div className="space-y-5"><h1 className="text-2xl">Prescriptions</h1>
      <p className="card p-4 text-sm text-ink/80">Prescription-only items need a prescription approved by our pharmacist. Your documents are private: only you and our verifying pharmacy staff can open them.</p>
      <div className="card max-w-xl p-5"><h2 className="mb-3 text-lg">Upload a prescription</h2>
        <AuthForm action={uploadPrescription} submitLabel="Upload" fields={[{ name: "file", label: "File (JPG, PNG, WebP or PDF, max 4 MB)", type: "file" }, { name: "notes", label: "Note for the pharmacist", optional: true }]} /></div>
      {!list.length ? <p className="card p-6 text-sm">No prescriptions yet.</p> : <ul className="space-y-3">{list.map((r) => (
        <li key={r.id} className="card flex flex-wrap items-center justify-between gap-2 p-4 text-sm"><span>{r.createdAt.toLocaleDateString("en-GB")}</span><span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold">{r.status}</span>
          <a href={`/api/prescriptions/${r.id}/file`} target="_blank" rel="noopener noreferrer" className="font-semibold text-secondary">View file</a>{r.notes && <span className="w-full text-ink/70">Note: {r.notes}</span>}</li>))}</ul>}</div>
  );
}
