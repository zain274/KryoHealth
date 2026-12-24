import { prisma } from "@/lib/prisma";
import { deleteCategoryAction, saveCategoryAction } from "@/app/actions/admin-catalog";
import { AdminForm, Check, Input, Select, SlugInput, Textarea } from "./form";
import { ImageUploader } from "./image-uploader";
import { ConfirmButton } from "./confirm";
import type { Category } from "@prisma/client";

const ICONS = ["pill", "flask-conical", "droplets", "baby", "activity", "heart-pulse", "stethoscope"];
export async function CategoryForm({ c }: { c?: Category }) {
  const tops = await prisma.category.findMany({ where: { parentId: null, deletedAt: null, id: c ? { not: c.id } : undefined }, orderBy: { name: "asc" } });
  const productCount = c ? await prisma.product.count({ where: { OR: [{ categoryId: c.id }, { subcategoryId: c.id }], deletedAt: null } }) : 0;
  const others = c ? await prisma.category.findMany({ where: { id: { not: c.id }, deletedAt: null }, orderBy: { name: "asc" } }) : [];
  return (
    <div className="space-y-5">
      <div className="card p-5"><AdminForm action={saveCategoryAction} hidden={c ? { id: c.id } : {}} submitLabel={c ? "Save changes" : "Create category"}>
        <Input name="name" label="Name *" defaultValue={c?.name} /><SlugInput defaultValue={c?.slug} />
        <Textarea name="description" label="Description" rows={3} defaultValue={c?.description ?? ""} />
        <div className="grid gap-4 sm:grid-cols-2"><Select name="icon" label="Icon" placeholder="Default" defaultValue={c?.icon ?? ""} options={ICONS.map((i) => ({ value: i, label: i }))} />
          <Select name="parentId" label="Parent category" placeholder="None (top level)" defaultValue={c?.parentId ?? ""} options={tops.map((t) => ({ value: t.id, label: t.name }))} /></div>
        <div className="grid gap-4 sm:grid-cols-2"><Input name="sortOrder" label="Display order" type="number" min="0" defaultValue={c?.sortOrder ?? 0} /><div className="pt-6"><Check name="isActive" label="Active (visible on the store)" defaultChecked={c ? c.isActive : true} /></div></div>
        <ImageUploader name="imageUrl" label="Category image" initial={c?.imageUrl ? [c.imageUrl] : []} /></AdminForm></div>
      {c && <form action={deleteCategoryAction} className="card space-y-3 border-red-200 p-5"><input type="hidden" name="id" value={c.id} /><h2 className="text-lg text-red-700">Delete category</h2>
        {productCount > 0 ? <><p className="text-sm">This category has <strong>{productCount}</strong> product(s). Choose where to move them before deleting.</p>
          <select name="moveTo" aria-label="Move products to" className="min-h-[44px] w-full max-w-xs rounded-xl border border-line px-3 text-sm"><option value="">Choose category…</option>{others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></> : <p className="text-sm">This category is empty and can be deleted.</p>}
        <ConfirmButton message="Delete this category permanently?" className="btn bg-red-600 text-white hover:bg-red-700">Delete category</ConfirmButton></form>}
    </div>
  );
}
