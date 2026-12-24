"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { clean } from "@/lib/sanitize";
import { encrypt } from "@/lib/crypto";
import { sendMail } from "@/lib/mail";
import { slugify } from "@/lib/utils";
import { GROUPS, parseGroup } from "@/lib/settings-schema";
import { saveSettings } from "@/lib/services/settings";
import { bannerSchema, blogSchema, fd, imageUrl, pageSchema } from "@/lib/validations/admin";
import { msg, uniqueSlug } from "@/lib/admin-utils";
import type { FormState } from "@/lib/auth/types";

const flat = (e: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }): FormState => ({ error: "Please fix the highlighted fields.", fieldErrors: e.flatten().fieldErrors });
const refresh = () => revalidatePath("/", "layout");
const RESERVED = new Set(["shop", "cart", "checkout", "wishlist", "account", "admin", "api", "login", "register", "forgot-password", "reset-password", "track-order", "blog", "product", "order-confirmation", "sitemap.xml", "robots.txt", "_next"]);

// ---------- banners ----------
export async function saveBannerAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("banners.manage"); const id = String(f.get("id") ?? "") || null;
  const p = bannerSchema.safeParse(fd(f)); if (!p.success) return flat(p.error);
  const img = String(f.get("imageUrl") ?? ""); if (!imageUrl.safeParse(img).success) return { fieldErrors: { imageUrl: ["Upload a banner image"] }, error: "A banner image is required." };
  const data = { heading: p.data.heading, description: p.data.description ?? null, buttonText: p.data.buttonText ?? null, buttonLink: p.data.buttonLink ?? null, sortOrder: p.data.sortOrder, isActive: p.data.isActive, imageUrl: img };
  const b = id ? await prisma.banner.update({ where: { id }, data }) : await prisma.banner.create({ data });
  await audit({ userId: u.id, action: id ? "banner.update" : "banner.create", entity: "Banner", entityId: b.id }); refresh();
  if (!id) redirect(`/admin/banners?${msg("Banner created")}`); return { success: "Banner saved." };
}
export async function deleteBannerAction(id: string) { const u = await requirePermission("banners.manage"); await prisma.banner.delete({ where: { id } }); await audit({ userId: u.id, action: "banner.delete", entity: "Banner", entityId: id }); refresh(); redirect(`/admin/banners?${msg("Banner deleted")}`); }
export async function toggleBannerAction(id: string) { await requirePermission("banners.manage"); const b = await prisma.banner.findUniqueOrThrow({ where: { id } }); await prisma.banner.update({ where: { id }, data: { isActive: !b.isActive } }); refresh(); redirect(`/admin/banners?${msg(b.isActive ? "Banner deactivated" : "Banner activated")}`); }

// ---------- pages ----------
export async function savePageAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("pages.manage"); const id = String(f.get("id") ?? "") || null;
  const p = pageSchema.safeParse(fd(f)); if (!p.success) return flat(p.error); const d = p.data;
  const slug = d.slug ? slugify(d.slug) : slugify(d.title);
  if (!slug || RESERVED.has(slug)) return { fieldErrors: { slug: ["That address is reserved. Choose another."] } };
  if (await prisma.page.findFirst({ where: { slug, id: id ? { not: id } : undefined } })) return { fieldErrors: { slug: ["Slug already in use"] } };
  const data = { title: d.title, slug, content: clean(d.content), status: d.status, seoTitle: d.seoTitle ?? null, metaDescription: d.metaDescription ?? null };
  const pg = id ? await prisma.page.update({ where: { id }, data }) : await prisma.page.create({ data });
  await audit({ userId: u.id, action: id ? "page.update" : "page.create", entity: "Page", entityId: pg.id }); refresh();
  if (!id) redirect(`/admin/pages?${msg("Page created")}`); return { success: "Page saved. Changes are live if it is published." };
}
export async function togglePageAction(id: string) { const u = await requirePermission("pages.manage"); const p = await prisma.page.findUniqueOrThrow({ where: { id } }); const to = p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"; await prisma.page.update({ where: { id }, data: { status: to } }); await audit({ userId: u.id, action: `page.${to === "PUBLISHED" ? "publish" : "unpublish"}`, entity: "Page", entityId: id }); refresh(); redirect(`/admin/pages?${msg(to === "PUBLISHED" ? "Page published" : "Page unpublished")}`); }
export async function deletePageAction(id: string) { const u = await requirePermission("pages.manage"); const p = await prisma.page.findUniqueOrThrow({ where: { id } }); await prisma.page.update({ where: { id }, data: { deletedAt: new Date(), status: "DRAFT", slug: `${p.slug}~${Date.now().toString(36)}`.slice(0, 190) } }); await audit({ userId: u.id, action: "page.delete", entity: "Page", entityId: id }); refresh(); redirect(`/admin/pages?${msg("Page deleted")}`); }

// ---------- blog ----------
export async function saveBlogAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("blogs.manage"); const id = String(f.get("id") ?? "") || null;
  const p = blogSchema.safeParse(fd(f)); if (!p.success) return flat(p.error); const d = p.data;
  const img = String(f.get("featuredImage") ?? ""); if (img && !imageUrl.safeParse(img).success) return { error: "Invalid image." };
  const slug = d.slug ? slugify(d.slug) : await uniqueSlug(d.title, async (s) => !!(await prisma.blog.findFirst({ where: { slug: s, id: id ? { not: id } : undefined } })));
  if (d.slug && (await prisma.blog.findFirst({ where: { slug, id: id ? { not: id } : undefined } }))) return { fieldErrors: { slug: ["Slug already in use"] } };
  const tagNames = [...new Set((d.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 15);
  const prev = id ? await prisma.blog.findUnique({ where: { id } }) : null;
  const data = { title: d.title, slug, excerpt: d.excerpt ?? null, content: clean(d.content), featuredImage: img || null, categoryId: d.categoryId ?? null, status: d.status, seoTitle: d.seoTitle ?? null, metaDescription: d.metaDescription ?? null,
    publishedAt: d.status === "PUBLISHED" ? prev?.publishedAt ?? new Date() : null, tags: { set: [] as { id: string }[], connectOrCreate: tagNames.map((n) => ({ where: { slug: slugify(n) }, create: { name: n, slug: slugify(n) } })) } };
  const b = id ? await prisma.blog.update({ where: { id }, data }) : await prisma.blog.create({ data: { ...data, tags: { connectOrCreate: data.tags.connectOrCreate } } });
  await audit({ userId: u.id, action: id ? "blog.update" : "blog.create", entity: "Blog", entityId: b.id }); refresh();
  if (!id) redirect(`/admin/blogs?${msg("Post created")}`); return { success: "Post saved." };
}
export async function deleteBlogAction(id: string) { const u = await requirePermission("blogs.manage"); const b = await prisma.blog.findUniqueOrThrow({ where: { id } }); await prisma.blog.update({ where: { id }, data: { deletedAt: new Date(), status: "DRAFT", slug: `${b.slug}~${Date.now().toString(36)}`.slice(0, 190) } }); await audit({ userId: u.id, action: "blog.delete", entity: "Blog", entityId: id }); refresh(); redirect(`/admin/blogs?${msg("Post deleted")}`); }
export async function addBlogCategoryAction(f: FormData) {
  await requirePermission("blogs.manage"); const name = String(f.get("name") ?? "").trim().slice(0, 80), slug = slugify(name);
  if (name.length < 2 || !slug) redirect(`/admin/blogs?${msg("Enter a category name", "err")}`);
  if (await prisma.blogCategory.findUnique({ where: { slug } })) redirect(`/admin/blogs?${msg("That category already exists", "err")}`);
  await prisma.blogCategory.create({ data: { name, slug } }); redirect(`/admin/blogs?${msg("Category added")}`);
}
export async function deleteBlogCategoryAction(id: string) { await requirePermission("blogs.manage"); await prisma.blog.updateMany({ where: { categoryId: id }, data: { categoryId: null } }); await prisma.blogCategory.delete({ where: { id } }); redirect(`/admin/blogs?${msg("Category deleted")}`); }

// ---------- settings ----------
export async function saveSettingsAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("settings.manage"); const group = String(f.get("group"));
  if (!GROUPS[group]) return { error: "Unknown settings group." };
  const { values, errors } = parseGroup(group, f); if (Object.keys(errors).length) return { error: "Please fix the highlighted fields.", fieldErrors: errors };
  if (values["smtp.password"]) values["smtp.password"] = encrypt(values["smtp.password"]);
  await saveSettings(group, values); await audit({ userId: u.id, action: "settings.update", entity: "SiteSetting", meta: { group, keys: Object.keys(values).filter((k) => k !== "smtp.password") } }); refresh();
  return { success: `${GROUPS[group].title} settings saved.` };
}
export async function sendTestEmailAction() {
  const u = await requirePermission("settings.manage"); const err = await sendMail({ to: u.email, subject: "KryoHealth test email", text: "SMTP is working. You can ignore this message." });
  redirect(`/admin/settings?tab=email&${err ? msg(`Test failed: ${err}`, "err") : msg(`Test email sent to ${u.email}`)}`);
}
