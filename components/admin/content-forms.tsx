import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { deleteBannerAction, saveBannerAction, savePageAction, saveBlogAction } from "@/app/actions/admin-content";
import { AdminForm, Check, Input, Select, SlugInput, Textarea } from "./form";
import { ImageUploader } from "./image-uploader";
import { ConfirmButton } from "./confirm";
import type { Banner, Blog, BlogTag, Page } from "@prisma/client";

export function BannerForm({ b }: { b?: Banner }) {
  return (
    <div className="space-y-5"><div className="card p-5"><AdminForm action={saveBannerAction} hidden={b ? { id: b.id } : {}} submitLabel={b ? "Save changes" : "Create banner"}>
      <Input name="heading" label="Heading *" defaultValue={b?.heading} /><Textarea name="description" label="Description" rows={2} defaultValue={b?.description ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2"><Input name="buttonText" label="Button text" defaultValue={b?.buttonText ?? ""} /><Input name="buttonLink" label="Button link" hint="/shop or https://…" defaultValue={b?.buttonLink ?? ""} /></div>
      <div className="grid gap-4 sm:grid-cols-2"><Input name="sortOrder" label="Display order" type="number" min="0" defaultValue={b?.sortOrder ?? 0} hint="Lowest number shows first" /><div className="pt-6"><Check name="isActive" label="Active" defaultChecked={b ? b.isActive : true} /></div></div>
      <ImageUploader name="imageUrl" label="Banner image *" initial={b?.imageUrl ? [b.imageUrl] : []} /></AdminForm></div>
      {b && <form action={deleteBannerAction.bind(null, b.id)} className="card border-red-200 p-5"><ConfirmButton message="Delete this banner?" className="btn bg-red-600 text-white hover:bg-red-700">Delete banner</ConfirmButton></form>}</div>
  );
}
export const BannerThumb = ({ url, alt }: { url: string; alt: string }) => <Image src={url} alt={alt} width={96} height={48} className="h-12 w-24 rounded-lg border border-line object-cover" />;

export function PageForm({ p }: { p?: Page }) {
  return (
    <div className="card p-5"><AdminForm action={savePageAction} hidden={p ? { id: p.id } : {}} submitLabel={p ? "Save changes" : "Create page"}>
      <Input name="title" label="Title *" defaultValue={p?.title} /><SlugInput defaultValue={p?.slug} nameField="title" />
      <Textarea name="content" label="Content (HTML)" rows={16} defaultValue={p?.content ?? ""} hint="Basic HTML (headings, paragraphs, lists, links, images). Scripts and unsafe code are removed automatically." />
      <div className="grid gap-4 sm:grid-cols-2"><Input name="seoTitle" label="SEO title" defaultValue={p?.seoTitle ?? ""} /><Select name="status" label="Status" defaultValue={p?.status ?? "DRAFT"} options={[{ value: "DRAFT", label: "Draft (unpublished)" }, { value: "PUBLISHED", label: "Published" }]} /></div>
      <Textarea name="metaDescription" label="Meta description" rows={2} defaultValue={p?.metaDescription ?? ""} /></AdminForm></div>
  );
}

export async function BlogForm({ b }: { b?: Blog & { tags: BlogTag[] } }) {
  const cats = await prisma.blogCategory.findMany({ orderBy: { name: "asc" } });
  return (
    <div className="card p-5"><AdminForm action={saveBlogAction} hidden={b ? { id: b.id } : {}} submitLabel={b ? "Save changes" : "Create post"}>
      <Input name="title" label="Title *" defaultValue={b?.title} /><SlugInput defaultValue={b?.slug} nameField="title" /><Textarea name="excerpt" label="Excerpt" rows={2} maxLength={500} defaultValue={b?.excerpt ?? ""} />
      <Textarea name="content" label="Content (HTML)" rows={16} defaultValue={b?.content ?? ""} hint="Basic HTML. Unsafe code is removed automatically. General information only, no medical claims." />
      <ImageUploader name="featuredImage" label="Featured image" initial={b?.featuredImage ? [b.featuredImage] : []} />
      <div className="grid gap-4 sm:grid-cols-2"><Select name="categoryId" label="Category" placeholder="None" defaultValue={b?.categoryId ?? ""} options={cats.map((c) => ({ value: c.id, label: c.name }))} /><Input name="tags" label="Tags" hint="Comma separated" defaultValue={b?.tags.map((t) => t.name).join(", ") ?? ""} /></div>
      <div className="grid gap-4 sm:grid-cols-2"><Input name="seoTitle" label="SEO title" defaultValue={b?.seoTitle ?? ""} /><Select name="status" label="Status" defaultValue={b?.status ?? "DRAFT"} options={[{ value: "DRAFT", label: "Draft" }, { value: "PUBLISHED", label: "Published" }]} /></div>
      <Textarea name="metaDescription" label="Meta description" rows={2} defaultValue={b?.metaDescription ?? ""} /></AdminForm></div>
  );
}
