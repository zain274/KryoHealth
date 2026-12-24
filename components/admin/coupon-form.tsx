import { prisma } from "@/lib/prisma";
import { saveCouponAction } from "@/app/actions/admin-commerce";
import { AdminForm, Check, Input, Select, Textarea } from "./form";
import type { Coupon } from "@prisma/client";
const ids = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);
const day = (d?: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
export async function CouponForm({ c }: { c?: Coupon }) {
  const cats = await prisma.category.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } });
  const [inc, exc] = await Promise.all([prisma.product.findMany({ where: { id: { in: ids(c?.productIds) } }, select: { sku: true } }), prisma.product.findMany({ where: { id: { in: ids(c?.excludedProductIds) } }, select: { sku: true } })]);
  const sel = new Set(ids(c?.categoryIds)); const g = "grid gap-4 sm:grid-cols-2";
  return (
    <AdminForm action={saveCouponAction} hidden={c ? { id: c.id } : {}} submitLabel={c ? "Save changes" : "Create coupon"}>
      <section className="card space-y-4 p-5"><div className={g}><Input name="code" label="Coupon code *" defaultValue={c?.code} style={{ textTransform: "uppercase" }} /><Select name="type" label="Discount type *" defaultValue={c?.type ?? "PERCENTAGE"} options={[{ value: "PERCENTAGE", label: "Percentage" }, { value: "FIXED", label: "Fixed amount" }, { value: "FREE_SHIPPING", label: "Free shipping" }]} /></div>
        <Input name="description" label="Description" defaultValue={c?.description ?? ""} />
        <div className="grid gap-4 sm:grid-cols-3"><Input name="value" label="Value" type="number" step="0.01" min="0" defaultValue={c ? Number(c.value) : ""} hint="% or Rs. (ignored for free shipping)" /><Input name="minOrderAmount" label="Minimum order (Rs.)" type="number" min="0" step="0.01" defaultValue={c?.minOrderAmount != null ? Number(c.minOrderAmount) : ""} /><Input name="maxDiscount" label="Maximum discount (Rs.)" type="number" min="0" step="0.01" defaultValue={c?.maxDiscount != null ? Number(c.maxDiscount) : ""} /></div>
        <div className="grid gap-4 sm:grid-cols-4"><Input name="startsAt" label="Start date" type="date" defaultValue={day(c?.startsAt)} /><Input name="expiresAt" label="Expiry date" type="date" defaultValue={day(c?.expiresAt)} hint="Valid through the end of this day" /><Input name="usageLimit" label="Total usage limit" type="number" min="0" step="1" defaultValue={c?.usageLimit ?? ""} /><Input name="usagePerCustomer" label="Uses per customer" type="number" min="0" step="1" defaultValue={c?.usagePerCustomer ?? ""} /></div></section>
      <section className="card space-y-4 p-5"><h2 className="text-lg">Applies to</h2><p className="text-xs text-ink/60">Leave empty to apply to everything.</p>
        <fieldset><legend className="mb-1 text-sm font-medium">Categories</legend><div className="grid gap-x-4 sm:grid-cols-3">{cats.map((k) => <label key={k.id} className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" name="categoryIds" value={k.id} defaultChecked={sel.has(k.id)} className="h-5 w-5 accent-[#078F91]" />{k.name}</label>)}</div></fieldset>
        <Textarea name="productSkus" label="Only these products (SKUs)" rows={2} hint="Comma or space separated" defaultValue={inc.map((p) => p.sku).join(", ")} /><Textarea name="excludedSkus" label="Excluded products (SKUs)" rows={2} defaultValue={exc.map((p) => p.sku).join(", ")} /></section>
      <Check name="isActive" label="Active" defaultChecked={c ? c.isActive : true} />
    </AdminForm>
  );
}
