import { deleteBrandAction, saveBrandAction } from "@/app/actions/admin-catalog";
import { AdminForm, Check, Input, SlugInput, Textarea } from "./form";
import { ImageUploader } from "./image-uploader";
import { ConfirmButton } from "./confirm";
import type { Brand } from "@prisma/client";
export function BrandForm({ b, productCount = 0 }: { b?: Brand; productCount?: number }) {
  return (
    <div className="space-y-5"><div className="card p-5"><AdminForm action={saveBrandAction} hidden={b ? { id: b.id } : {}} submitLabel={b ? "Save changes" : "Create brand"}>
      <Input name="name" label="Name *" defaultValue={b?.name} /><SlugInput defaultValue={b?.slug} /><Textarea name="description" label="Description" rows={3} defaultValue={b?.description ?? ""} />
      <ImageUploader name="logoUrl" label="Brand logo" initial={b?.logoUrl ? [b.logoUrl] : []} /><Check name="isActive" label="Active" defaultChecked={b ? b.isActive : true} /></AdminForm></div>
      {b && <form action={deleteBrandAction.bind(null, b.id)} className="card space-y-3 border-red-200 p-5"><h2 className="text-lg text-red-700">Delete brand</h2>
        <p className="text-sm">{productCount ? `${productCount} product(s) use this brand; they will be kept but left without a brand.` : "No products use this brand."}</p>
        <ConfirmButton message="Delete this brand?" className="btn bg-red-600 text-white hover:bg-red-700">Delete brand</ConfirmButton></form>}</div>
  );
}
