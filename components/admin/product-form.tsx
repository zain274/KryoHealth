import { prisma } from "@/lib/prisma";
import { saveProductAction } from "@/app/actions/admin-catalog";
import { AdminForm, Check, Input, Select, SlugInput, Textarea } from "./form";
import { ImageUploader } from "./image-uploader";
import { SpecEditor } from "./spec-editor";
import type { Prisma } from "@prisma/client";

type P = Prisma.ProductGetPayload<{ include: { images: true; specifications: true; inventory: true } }>;
const day = (d?: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
export async function ProductForm({ p }: { p?: P }) {
  const [cats, brands, taxes] = await Promise.all([prisma.category.findMany({ where: { deletedAt: null }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }), prisma.brand.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }), prisma.taxRate.findMany({ where: { isActive: true } })]);
  const tops = cats.filter((c) => !c.parentId), subs = cats.filter((c) => c.parentId);
  const sec = "card space-y-4 p-5"; const grid = "grid gap-4 sm:grid-cols-2";
  const tags = Array.isArray(p?.tags) ? (p!.tags as string[]).join(", ") : "";
  return (
    <AdminForm action={saveProductAction} hidden={p ? { id: p.id } : {}} submitLabel={p ? "Save changes" : "Create product"}>
      <section className={sec}><h2 className="text-lg">Basics</h2>
        <Input name="name" label="Product name *" defaultValue={p?.name} maxLength={200} /><div className={grid}><SlugInput defaultValue={p?.slug} /><Input name="sku" label="SKU *" defaultValue={p?.sku} /></div>
        <div className={grid}><Input name="barcode" label="Barcode" defaultValue={p?.barcode ?? ""} />
          <Select name="brandId" label="Brand" placeholder="No brand" defaultValue={p?.brandId ?? ""} options={brands.map((b) => ({ value: b.id, label: b.name }))} /></div>
        <div className={grid}><Select name="categoryId" label="Category *" placeholder="Choose…" defaultValue={p?.categoryId ?? ""} options={tops.map((c) => ({ value: c.id, label: c.name }))} />
          <Select name="subcategoryId" label="Subcategory" placeholder="None" defaultValue={p?.subcategoryId ?? ""} options={subs.map((c) => ({ value: c.id, label: `${tops.find((t) => t.id === c.parentId)?.name} › ${c.name}` }))} hint="Must belong to the chosen category." /></div>
        <Textarea name="shortDescription" label="Short description" rows={2} maxLength={500} defaultValue={p?.shortDescription ?? ""} />
        <Textarea name="description" label="Full description" rows={6} defaultValue={p?.description ?? ""} hint="Use manufacturer-approved wording only. No unverified health claims." /></section>
      <section className={sec}><h2 className="text-lg">Pricing &amp; stock</h2>
        <div className="grid gap-4 sm:grid-cols-3"><Input name="regularPrice" label="Regular price (Rs.) *" type="number" step="0.01" min="0" defaultValue={p ? Number(p.regularPrice) : ""} />
          <Input name="salePrice" label="Sale price (Rs.)" type="number" step="0.01" min="0" defaultValue={p?.salePrice != null ? Number(p.salePrice) : ""} /><Input name="costPrice" label="Cost price (Rs.)" type="number" step="0.01" min="0" defaultValue={p?.costPrice != null ? Number(p.costPrice) : ""} /></div>
        <div className="grid gap-4 sm:grid-cols-3"><Select name="taxRateId" label="Tax rate" placeholder="No tax" defaultValue={p?.taxRateId ?? ""} options={taxes.map((t) => ({ value: t.id, label: `${t.name} (${Number(t.rate)}%)` }))} />
          <Input name="stock" label="Stock quantity" type="number" min="0" step="1" defaultValue={p?.inventory?.quantity ?? 0} /><Input name="minStock" label="Low-stock alert at" type="number" min="0" step="1" defaultValue={p?.inventory?.minStockAlert ?? 10} /></div>
        <div className={grid}><Input name="weightGrams" label="Weight (grams)" type="number" min="0" step="1" defaultValue={p?.weightGrams ?? ""} /><Input name="tags" label="Tags" hint="Comma separated" defaultValue={tags} /></div></section>
      <section className={sec}><h2 className="text-lg">Images &amp; details</h2>
        <ImageUploader name="images" label="Product images & gallery" max={12} initial={p?.images.map((i) => i.url)} />
        <SpecEditor initial={p?.specifications.map((s) => ({ name: s.name, value: s.value }))} />
        <Textarea name="ingredients" label="Ingredients" rows={3} defaultValue={p?.ingredients ?? ""} /><Textarea name="usageInfo" label="Usage information (from the manufacturer)" rows={3} defaultValue={p?.usageInfo ?? ""} />
        <div className={grid}><Input name="expiryDate" label="Expiry date" type="date" defaultValue={day(p?.expiryDate)} /><Input name="batchInfo" label="Batch information" defaultValue={p?.batchInfo ?? ""} /></div></section>
      <section className={sec}><h2 className="text-lg">Visibility</h2>
        <Select name="status" label="Status" defaultValue={p?.status ?? "DRAFT"} options={[{ value: "DRAFT", label: "Draft (hidden)" }, { value: "ACTIVE", label: "Active (visible)" }, { value: "INACTIVE", label: "Inactive (hidden)" }]} className="max-w-xs" />
        <div className="grid sm:grid-cols-2"><Check name="isFeatured" label="Featured product" defaultChecked={p?.isFeatured} /><Check name="isBestSeller" label="Best seller" defaultChecked={p?.isBestSeller} /><Check name="isNewArrival" label="New arrival" defaultChecked={p?.isNewArrival} />
          <Check name="prescriptionRequired" label="Prescription required" defaultChecked={p?.prescriptionRequired} /></div></section>
    </AdminForm>
  );
}
