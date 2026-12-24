import { deleteZoneAction, saveMethodAction, deleteMethodAction, saveZoneAction, saveTaxAction, saveSupplierAction } from "@/app/actions/admin-ops";
import { AdminForm, Check, Input, Textarea } from "./form";
import { ConfirmButton } from "./confirm";
import type { ShippingMethod, ShippingZone, Supplier, TaxRate } from "@prisma/client";
const arr = (v: unknown) => (Array.isArray(v) ? (v as string[]).join(", ") : "");
const sel = "min-h-[44px] rounded-xl border border-line bg-white px-2 text-sm";

export function ZoneForm({ z }: { z?: ShippingZone }) {
  return <div className="card p-5"><AdminForm action={saveZoneAction} hidden={z ? { id: z.id } : {}} submitLabel={z ? "Save zone" : "Create zone"}>
    <Input name="name" label="Zone name *" defaultValue={z?.name} />
    <Textarea name="provinces" label="Provinces" rows={2} defaultValue={arr(z?.provinces)} hint="Comma separated, e.g. Sindh, Punjab. Leave provinces and cities empty to make this the default zone for everywhere else." />
    <Textarea name="cities" label="Cities (optional)" rows={2} defaultValue={arr(z?.cities)} hint="City-based pricing beats province pricing, which beats the default zone." /><Check name="isActive" label="Active" defaultChecked={z ? z.isActive : true} /></AdminForm></div>;
}
export function MethodRow({ m, zoneId }: { m?: ShippingMethod; zoneId: string }) {
  const id = m?.id ?? "new";
  return (
    <form action={saveMethodAction} className="card flex flex-wrap items-end gap-2 p-3 text-sm"><input type="hidden" name="zoneId" value={zoneId} />{m && <input type="hidden" name="id" value={m.id} />}
      <label className="min-w-[140px] flex-1 font-medium">Method<input name="name" required defaultValue={m?.name} placeholder="Standard delivery" className={`${sel} mt-1 w-full`} /></label>
      <label className="w-28 font-medium">Charge (Rs.)<input name="charge" type="number" step="0.01" min="0" required defaultValue={m ? Number(m.charge) : ""} className={`${sel} mt-1 w-full`} /></label>
      <label className="w-32 font-medium">Free above<input name="freeThreshold" type="number" step="0.01" min="0" defaultValue={m?.freeThreshold != null ? Number(m.freeThreshold) : ""} className={`${sel} mt-1 w-full`} /></label>
      <label className="w-20 font-medium">Days min<input name="estimatedDaysMin" type="number" min="0" defaultValue={m?.estimatedDaysMin ?? ""} className={`${sel} mt-1 w-full`} /></label>
      <label className="w-20 font-medium">Days max<input name="estimatedDaysMax" type="number" min="0" defaultValue={m?.estimatedDaysMax ?? ""} className={`${sel} mt-1 w-full`} /></label>
      <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" name="isActive" defaultChecked={m ? m.isActive : true} className="h-5 w-5 accent-[#078F91]" />Active</label>
      <button className="btn-primary !min-h-[44px]">{m ? "Save" : "Add method"}</button>
      {m && <ConfirmButton message="Delete this method?" formAction={deleteMethodAction.bind(null, id, zoneId)} className="btn !min-h-[44px] bg-red-600 text-white">Delete</ConfirmButton>}</form>
  );
}
export const DeleteZone = ({ id }: { id: string }) => <form action={deleteZoneAction.bind(null, id)} className="card border-red-200 p-5"><ConfirmButton message="Delete this zone and its methods?" className="btn bg-red-600 text-white hover:bg-red-700">Delete zone</ConfirmButton></form>;

export function TaxForm({ t }: { t?: TaxRate }) {
  return <div className="card p-5"><AdminForm action={saveTaxAction} hidden={t ? { id: t.id } : {}} submitLabel={t ? "Save changes" : "Add tax rate"}>
    <div className="grid gap-4 sm:grid-cols-2"><Input name="name" label="Name *" defaultValue={t?.name} placeholder="GST" /><Input name="taxClass" label="Tax class" defaultValue={t?.taxClass ?? "standard"} hint="e.g. standard, reduced, zero" /></div>
    <div className="grid gap-4 sm:grid-cols-2"><Input name="rate" label="Rate (%) *" type="number" step="0.01" min="0" max="100" defaultValue={t ? Number(t.rate) : ""} /><Input name="region" label="Applicable region" defaultValue={t?.region ?? ""} hint="e.g. PK or Sindh (informational)" /></div>
    <Check name="isActive" label="Active (inactive rates are ignored at checkout)" defaultChecked={t ? t.isActive : true} /></AdminForm></div>;
}
export function SupplierForm({ s }: { s?: Supplier }) {
  return <div className="card p-5"><AdminForm action={saveSupplierAction} hidden={s ? { id: s.id } : {}} submitLabel={s ? "Save changes" : "Create supplier"}>
    <Input name="name" label="Supplier name *" defaultValue={s?.name} /><div className="grid gap-4 sm:grid-cols-3"><Input name="contact" label="Contact person" defaultValue={s?.contact ?? ""} /><Input name="email" label="Email" type="email" defaultValue={s?.email ?? ""} /><Input name="phone" label="Phone" defaultValue={s?.phone ?? ""} /></div>
    <Textarea name="address" label="Address" rows={2} defaultValue={s?.address ?? ""} /><Check name="isActive" label="Active" defaultChecked={s ? s.isActive : true} /></AdminForm></div>;
}
