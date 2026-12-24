"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { parseCsv } from "@/lib/csv";
import { slugify } from "@/lib/utils";
import { applyStock, InventoryError } from "@/lib/services/inventory";
import { brandSchema, categorySchema, fd, imageUrl, productSchema, stockSchema } from "@/lib/validations/admin";
import { msg, uniqueSlug } from "@/lib/admin-utils";
import type { FormState } from "@/lib/auth/types";

const TX_OPTS = { timeout: 20_000, maxWait: 10_000 } as const;
const flat = (e: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }): FormState => ({ error: "Please fix the highlighted fields.", fieldErrors: e.flatten().fieldErrors });
const refresh = () => { revalidatePath("/", "layout"); };
const D = (n: number) => new Prisma.Decimal(n);
const clip = (s: string | null | undefined, max = 190) => (s ? s.slice(0, max) : null);

function formatSaveError(e: unknown): string {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    const metaTarget = Array.isArray(e.meta?.target) ? e.meta.target.join(", ") : String(e.meta?.target ?? "");
    if (e.code === "P2002") return `Duplicate value${metaTarget ? ` (${metaTarget})` : ""}. Change the SKU, slug, or barcode and try again.`;
    if (e.code === "P2000") return `One of the fields is too long for the database column (${String(e.meta?.column_name ?? "unknown")}).`;
    if (e.code === "P2003") return `Invalid related record (category, brand, or tax rate). Refresh the page and re-select.`;
    if (e.code === "P2025") return "This product no longer exists in the database.";
    if (e.code === "P2028") return "Database transaction timed out. Please save again.";
    return `Couldn't save the product (${e.code}): ${e.message}`;
  }
  return `Couldn't save the product: ${e instanceof Error ? e.message : String(e)}`;
}

// ============ PRODUCTS ============
async function readProduct(f: FormData) {
  const p = productSchema.safeParse(fd(f));
  const rawImages = f.getAll("images").map((v) => String(v).trim()).filter(Boolean);
  const images = Array.from(new Set(rawImages));
  const specs = f.getAll("specName")
    .map((n, i) => ({ name: String(n).trim().slice(0, 190), value: String(f.getAll("specValue")[i] ?? "").trim().slice(0, 190) }))
    .filter((s) => s.name && s.value)
    .slice(0, 50);
  const bad = images.find((u) => !imageUrl.safeParse(u).success);
  if (!p.success) return { err: flat(p.error) };
  if (bad || images.length > 12) return { err: { error: bad ? `Invalid image URL: ${bad}` : "Too many images (max 12)." } as FormState };
  const tooLong = images.find((u) => u.length > 191);
  if (tooLong) return { err: { error: "One uploaded image URL exceeds the 191-character database limit." } as FormState };
  return { data: p.data, images, specs };
}

export async function saveProductAction(_: FormState, f: FormData): Promise<FormState> {
  const id = String(f.get("id") ?? "").trim() || null;
  const user = await requirePermission(id ? "products.update" : "products.create");
  const r = await readProduct(f);
  if (r.err) return r.err;
  const { data: d, images, specs } = r;

  try {
    const dup = await prisma.product.findFirst({
      where: { id: id ? { not: id } : undefined, OR: [{ sku: d.sku }, ...(d.barcode ? [{ barcode: d.barcode }] : [])] },
    });
    if (dup) {
      return {
        error: "Fix the highlighted fields.",
        fieldErrors: { [dup.sku === d.sku ? "sku" : "barcode"]: ["Already used by another product"] },
      };
    }
    if (d.subcategoryId) {
      const sub = await prisma.category.findFirst({ where: { id: d.subcategoryId, parentId: d.categoryId } });
      if (!sub) return { fieldErrors: { subcategoryId: ["Not a subcategory of the chosen category"] } };
    }
    const rawSlug = d.slug ? slugify(d.slug).slice(0, 190) : "";
    if (rawSlug) {
      const slugTaken = await prisma.product.findFirst({ where: { slug: rawSlug, id: id ? { not: id } : undefined } });
      if (slugTaken) return { fieldErrors: { slug: ["Slug already in use"] } };
    }
    const slug = rawSlug || (await uniqueSlug(d.name.slice(0, 180), async (s) => !!(await prisma.product.findFirst({ where: { slug: s, id: id ? { not: id } : undefined } }))));

    const data = {
      name: d.name.slice(0, 190),
      slug: slug.slice(0, 190),
      sku: d.sku.slice(0, 60),
      barcode: clip(d.barcode, 60),
      categoryId: d.categoryId,
      subcategoryId: d.subcategoryId ?? null,
      brandId: d.brandId ?? null,
      taxRateId: d.taxRateId ?? null,
      shortDescription: d.shortDescription ?? null,
      description: d.description ?? null,
      ingredients: d.ingredients ?? null,
      usageInfo: d.usageInfo ?? null,
      regularPrice: D(d.regularPrice),
      salePrice: d.salePrice != null ? D(d.salePrice) : null,
      costPrice: d.costPrice != null ? D(d.costPrice) : null,
      weightGrams: d.weightGrams ?? null,
      status: d.status,
      isFeatured: d.isFeatured,
      isBestSeller: d.isBestSeller,
      isNewArrival: d.isNewArrival,
      prescriptionRequired: d.prescriptionRequired,
      tags: d.tags ? d.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 30) : Prisma.JsonNull,
      expiryDate: d.expiryDate ?? null,
      batchInfo: clip(d.batchInfo, 190),
    };
    const imgs = images.map((url, i) => ({ url, sortOrder: i, isPrimary: i === 0, alt: d.name.slice(0, 190) }));

    let pid: string;
    if (!id) {
      const p = await prisma.product.create({
        data: {
          ...data,
          ...(imgs.length ? { images: { create: imgs } } : {}),
          ...(specs.length ? { specifications: { create: specs.map((s, i) => ({ ...s, sortOrder: i })) } } : {}),
          inventory: { create: { quantity: 0, minStockAlert: d.minStock } },
        },
      });
      pid = p.id;
      if (d.stock > 0) {
        await prisma.$transaction(
          (tx) => applyStock(tx, { productId: pid, type: "STOCK_IN", qty: d.stock, note: "Initial stock", userId: user.id }),
          TX_OPTS
        );
      }
    } else {
      await prisma.product.update({ where: { id }, data });

      if (imgs.length > 0) {
        await prisma.$transaction([
          prisma.productImage.deleteMany({ where: { productId: id } }),
          prisma.productImage.createMany({ data: imgs.map((x) => ({ ...x, productId: id })) }),
        ]);
      } else {
        await prisma.productImage.deleteMany({ where: { productId: id } });
      }

      if (specs.length > 0) {
        await prisma.$transaction([
          prisma.productSpecification.deleteMany({ where: { productId: id } }),
          prisma.productSpecification.createMany({ data: specs.map((s, i) => ({ ...s, productId: id, sortOrder: i })) }),
        ]);
      } else {
        await prisma.productSpecification.deleteMany({ where: { productId: id } });
      }

      const cur = await prisma.inventory.upsert({
        where: { productId: id },
        update: { minStockAlert: d.minStock },
        create: { productId: id, quantity: 0, minStockAlert: d.minStock },
      });
      if (cur.quantity !== d.stock) {
        await prisma.$transaction(
          (tx) => applyStock(tx, { productId: id, type: "ADJUSTMENT", qty: d.stock, note: "Edited on product form", userId: user.id }),
          TX_OPTS
        );
      }
      pid = id;
    }

    await audit({ userId: user.id, action: id ? "product.update" : "product.create", entity: "Product", entityId: pid, meta: { sku: d.sku, price: d.regularPrice } });
    refresh();
    if (!id) redirect(`/admin/products/${pid}?${msg("Product created")}`);
    return { success: "Product saved. The storefront is updated." };
  } catch (e) {
    if (e instanceof InventoryError) return { error: e.message };
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    console.error("[saveProductAction]", e);
    return { error: formatSaveError(e) };
  }
}

async function removeProducts(ids: string[], userId: string) {
  let hard = 0, soft = 0;
  for (const id of ids) {
    const used = (await prisma.orderItem.count({ where: { productId: id } })) + (await prisma.purchaseItem.count({ where: { productId: id } }));
    if (used) { await prisma.product.update({ where: { id }, data: { deletedAt: new Date(), status: "INACTIVE", barcode: null } }); await prisma.cartItem.deleteMany({ where: { productId: id } }); soft++; }
    else { await prisma.$transaction([prisma.stockMovement.deleteMany({ where: { productId: id } }), prisma.cartItem.deleteMany({ where: { productId: id } }), prisma.wishlistItem.deleteMany({ where: { productId: id } }), prisma.review.deleteMany({ where: { productId: id } }), prisma.product.delete({ where: { id } })]); hard++; }
    await audit({ userId, action: "product.delete", entity: "Product", entityId: id });
  }
  refresh(); return { hard, soft };
}
export async function deleteProductAction(id: string) {
  const u = await requirePermission("products.delete"); const r = await removeProducts([id], u.id);
  redirect(`/admin/products?${msg(r.soft ? "Product has order history, so it was archived instead of erased" : "Product deleted")}`);
}
export async function duplicateProductAction(id: string) {
  const u = await requirePermission("products.create");
  const p = await prisma.product.findUniqueOrThrow({ where: { id }, include: { images: true, specifications: true, inventory: true } });
  const slug = await uniqueSlug(`${p.name} copy`, async (s) => !!(await prisma.product.findUnique({ where: { slug: s } })));
  const { id: _i, createdAt: _c, updatedAt: _u, barcode: _b, images, specifications, inventory, ...rest } = p;
  const n = await prisma.product.create({ data: { ...rest, tags: rest.tags ?? Prisma.JsonNull, name: `${p.name} (Copy)`.slice(0, 190), slug: slug.slice(0, 190), sku: `${p.sku}-C${Date.now().toString(36).toUpperCase()}`.slice(0, 60), status: "DRAFT", soldCount: 0, ratingAvg: 0, ratingCount: 0,
    images: { create: images.map((i) => ({ url: i.url, alt: i.alt, sortOrder: i.sortOrder, isPrimary: i.isPrimary })) }, specifications: { create: specifications.map((s) => ({ name: s.name, value: s.value, sortOrder: s.sortOrder })) }, inventory: { create: { quantity: 0, minStockAlert: inventory?.minStockAlert ?? 10 } } } });
  await audit({ userId: u.id, action: "product.duplicate", entity: "Product", entityId: n.id, meta: { from: id } }); refresh();
  redirect(`/admin/products/${n.id}?${msg("Duplicated as draft. Review the SKU and details.")}`);
}

export async function bulkProductsAction(f: FormData) {
  const intent = String(f.get("intent")), ids = f.getAll("ids").map(String).slice(0, 500);
  const perm = intent === "delete" ? "products.delete" : intent === "stock" ? "inventory.manage" : "products.update";
  const u = await requirePermission(perm);
  if (!ids.length) redirect(`/admin/products?${msg("Select at least one product", "err")}`);
  const val = Number(f.get("value"));
  if (intent === "delete") { const r = await removeProducts(ids, u.id); redirect(`/admin/products?${msg(`${r.hard} deleted, ${r.soft} archived (had order history)`)}`); }
  if (intent === "activate" || intent === "deactivate") { await prisma.product.updateMany({ where: { id: { in: ids }, deletedAt: null }, data: { status: intent === "activate" ? "ACTIVE" : "INACTIVE" } }); }
  else if (intent === "price") {
    if (!Number.isFinite(val) || val <= -100 || val > 1000) redirect(`/admin/products?${msg("Enter a percentage between -99 and 1000", "err")}`);
    const rows = await prisma.product.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, regularPrice: true, salePrice: true } });
    await prisma.$transaction(rows.map((p) => prisma.product.update({ where: { id: p.id }, data: { regularPrice: D(Math.round(Number(p.regularPrice) * (1 + val / 100) * 100) / 100), salePrice: p.salePrice != null ? D(Math.round(Number(p.salePrice) * (1 + val / 100) * 100) / 100) : null } })));
  } else if (intent === "stock") {
    if (!Number.isInteger(val) || val < 0) redirect(`/admin/products?${msg("Enter a whole number, 0 or more", "err")}`);
    for (const id of ids) await prisma.$transaction((tx) => applyStock(tx, { productId: id, type: "ADJUSTMENT", qty: val, note: "Bulk stock update", userId: u.id }), TX_OPTS);
  } else redirect(`/admin/products?${msg("Unknown action", "err")}`);
  await audit({ userId: u.id, action: `product.bulk.${intent}`, entity: "Product", meta: { count: ids.length, value: val } }); refresh();
  redirect(`/admin/products?${msg(`Updated ${ids.length} product(s)`)}`);
}

export async function importProductsAction(f: FormData) {
  const u = await requirePermission("products.create"); await requirePermission("products.update");
  const file = f.get("file");
  if (!(file instanceof File) || !file.size || file.size > 2_000_000) redirect(`/admin/products?${msg("Choose a CSV file under 2 MB", "err")}`);
  const rows = parseCsv((await file.text()).replace(/^\uFEFF/, "")); const head = rows.shift()?.map((h) => h.trim().toLowerCase()) ?? [];
  const need = ["name", "sku", "category", "regularprice"]; if (need.some((h) => !head.includes(h))) redirect(`/admin/products?${msg("CSV needs columns: name, sku, category (slug), regularPrice. Optional: brand (slug), salePrice, stock, status, prescriptionRequired", "err")}`);
  const col = (r: string[], n: string) => (r[head.indexOf(n)] ?? "").trim();
  const [cats, brands] = await Promise.all([prisma.category.findMany(), prisma.brand.findMany()]);
  let ok = 0; const errs: string[] = [];
  for (const [i, r] of rows.slice(0, 1000).entries()) {
    try {
      const cat = cats.find((c) => c.slug === col(r, "category")); if (!cat) throw new Error("unknown category");
      const brand = col(r, "brand") ? brands.find((b) => b.slug === col(r, "brand")) : undefined; if (col(r, "brand") && !brand) throw new Error("unknown brand");
      const reg = Number(col(r, "regularprice")), sale = col(r, "saleprice") ? Number(col(r, "saleprice")) : null, stock = col(r, "stock") ? Number(col(r, "stock")) : null;
      if (!col(r, "name") || !col(r, "sku") || !(reg >= 0) || (sale != null && !(sale >= 0 && sale < reg)) || (stock != null && !(Number.isInteger(stock) && stock >= 0))) throw new Error("invalid values");
      const status = (["ACTIVE", "DRAFT", "INACTIVE"].includes(col(r, "status").toUpperCase()) ? col(r, "status").toUpperCase() : "DRAFT") as "ACTIVE" | "DRAFT" | "INACTIVE";
      const rx = ["true", "yes", "1"].includes(col(r, "prescriptionrequired").toLowerCase());
      const ex = await prisma.product.findUnique({ where: { sku: col(r, "sku") } });
      const base = { name: col(r, "name").slice(0, 190), categoryId: cat.id, brandId: brand?.id ?? null, regularPrice: D(reg), salePrice: sale != null ? D(sale) : null, status, prescriptionRequired: rx };
      await prisma.$transaction(async (tx) => {
        const p = ex ? await tx.product.update({ where: { id: ex.id }, data: base })
          : await tx.product.create({ data: { ...base, sku: col(r, "sku").slice(0, 60), slug: (await uniqueSlug(col(r, "name").slice(0, 180), async (s) => !!(await tx.product.findUnique({ where: { slug: s } })))).slice(0, 190), inventory: { create: { quantity: 0 } } } });
        if (stock != null) await applyStock(tx, { productId: p.id, type: "ADJUSTMENT", qty: stock, note: "CSV import", userId: u.id });
      }, TX_OPTS);
      ok++;
    } catch (e) { errs.push(`row ${i + 2}: ${(e as Error).message}`); }
  }
  await audit({ userId: u.id, action: "product.import", entity: "Product", meta: { ok, errors: errs.length } }); refresh();
  redirect(`/admin/products?${msg(`Imported ${ok} product(s).${errs.length ? ` ${errs.length} skipped (${errs.slice(0, 3).join("; ")}${errs.length > 3 ? "…" : ""})` : ""}`, errs.length && !ok ? "err" : "ok")}`);
}

// ============ CATEGORIES ============
export async function saveCategoryAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("categories.manage"); const id = String(f.get("id") ?? "") || null;
  const p = categorySchema.safeParse(fd(f)); if (!p.success) return flat(p.error); const d = p.data;
  const img = String(f.get("imageUrl") ?? "").trim(); if (img && !imageUrl.safeParse(img).success) return { error: "Invalid image." };
  if (d.parentId) {
    if (d.parentId === id) return { fieldErrors: { parentId: ["A category can't be its own parent"] } };
    const par = await prisma.category.findUnique({ where: { id: d.parentId } }); if (!par || par.parentId) return { fieldErrors: { parentId: ["Choose a top-level category (one level of nesting)"] } };
    if (id && (await prisma.category.count({ where: { parentId: id } }))) return { fieldErrors: { parentId: ["This category has subcategories, so it must stay top-level"] } };
  }
  const slug = d.slug ? slugify(d.slug).slice(0, 190) : (await uniqueSlug(d.name.slice(0, 180), async (s) => !!(await prisma.category.findFirst({ where: { slug: s, id: id ? { not: id } : undefined } })))).slice(0, 190);
  if (d.slug && (await prisma.category.findFirst({ where: { slug, id: id ? { not: id } : undefined } }))) return { fieldErrors: { slug: ["Slug already in use"] } };
  const data = { name: d.name.slice(0, 190), slug, description: d.description ?? null, icon: d.icon ?? null, parentId: d.parentId ?? null, sortOrder: d.sortOrder, isActive: d.isActive, imageUrl: img || null };
  try {
    const c = id ? await prisma.category.update({ where: { id }, data }) : await prisma.category.create({ data });
    await audit({ userId: u.id, action: id ? "category.update" : "category.create", entity: "Category", entityId: c.id }); refresh();
    if (!id) redirect(`/admin/categories?${msg("Category created")}`);
    return { success: "Category saved." };
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    console.error("[saveCategoryAction]", e);
    return { error: formatSaveError(e) };
  }
}
export async function deleteCategoryAction(f: FormData) {
  const u = await requirePermission("categories.manage"); const id = String(f.get("id")), to = String(f.get("moveTo") ?? "");
  const [products, kids] = await Promise.all([prisma.product.count({ where: { OR: [{ categoryId: id }, { subcategoryId: id }], deletedAt: null } }), prisma.category.count({ where: { parentId: id } })]);
  if (kids) redirect(`/admin/categories/${id}?${msg("Delete or move its subcategories first", "err")}`);
  if (products) {
    if (!to || to === id) redirect(`/admin/categories/${id}?${msg(`This category has ${products} product(s). Choose another category to move them to.`, "err")}`);
    const target = await prisma.category.findFirst({ where: { id: to, deletedAt: null } }); if (!target) redirect(`/admin/categories/${id}?${msg("Target category not found", "err")}`);
    await prisma.product.updateMany({ where: { categoryId: id }, data: { categoryId: to, subcategoryId: null } });
    await prisma.product.updateMany({ where: { subcategoryId: id }, data: { subcategoryId: null } });
  }
  await prisma.category.delete({ where: { id } });
  await audit({ userId: u.id, action: "category.delete", entity: "Category", entityId: id, meta: { movedTo: to || null } }); refresh();
  redirect(`/admin/categories?${msg("Category deleted")}`);
}
export async function moveCategoryAction(id: string, dir: "up" | "down") {
  await requirePermission("categories.manage");
  const c = await prisma.category.findUniqueOrThrow({ where: { id } });
  const sibs = await prisma.category.findMany({ where: { parentId: c.parentId }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const i = sibs.findIndex((s) => s.id === id), j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= sibs.length) return;
  [sibs[i], sibs[j]] = [sibs[j], sibs[i]];
  await prisma.$transaction(sibs.map((s, k) => prisma.category.update({ where: { id: s.id }, data: { sortOrder: k } }))); refresh();
}

// ============ BRANDS ============
export async function saveBrandAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("brands.manage"); const id = String(f.get("id") ?? "") || null;
  const p = brandSchema.safeParse(fd(f)); if (!p.success) return flat(p.error); const d = p.data;
  const logo = String(f.get("logoUrl") ?? "").trim(); if (logo && !imageUrl.safeParse(logo).success) return { error: "Invalid logo." };
  const slug = d.slug ? slugify(d.slug).slice(0, 190) : (await uniqueSlug(d.name.slice(0, 180), async (s) => !!(await prisma.brand.findFirst({ where: { slug: s, id: id ? { not: id } : undefined } })))).slice(0, 190);
  if (d.slug && (await prisma.brand.findFirst({ where: { slug, id: id ? { not: id } : undefined } }))) return { fieldErrors: { slug: ["Slug already in use"] } };
  const data = { name: d.name.slice(0, 190), slug, description: d.description ?? null, isActive: d.isActive, logoUrl: logo || null };
  try {
    const b = id ? await prisma.brand.update({ where: { id }, data }) : await prisma.brand.create({ data });
    await audit({ userId: u.id, action: id ? "brand.update" : "brand.create", entity: "Brand", entityId: b.id }); refresh();
    if (!id) redirect(`/admin/brands?${msg("Brand created")}`);
    return { success: "Brand saved." };
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    console.error("[saveBrandAction]", e);
    return { error: formatSaveError(e) };
  }
}
export async function deleteBrandAction(id: string) {
  const u = await requirePermission("brands.manage");
  const n = await prisma.product.updateMany({ where: { brandId: id }, data: { brandId: null } });
  await prisma.brand.delete({ where: { id } });
  await audit({ userId: u.id, action: "brand.delete", entity: "Brand", entityId: id, meta: { unassigned: n.count } }); refresh();
  redirect(`/admin/brands?${msg(`Brand deleted${n.count ? `. ${n.count} product(s) are now brand-less.` : ""}`)}`);
}

// ============ INVENTORY ============
export async function stockAction(f: FormData) {
  const u = await requirePermission("inventory.manage");
  const p = stockSchema.safeParse(fd(f)); if (!p.success) redirect(`/admin/inventory?${msg("Enter a valid quantity", "err")}`);
  try { const bal = await prisma.$transaction((tx) => applyStock(tx, { ...p.data, userId: u.id, qty: p.data.qty }), TX_OPTS); await audit({ userId: u.id, action: `stock.${p.data.type.toLowerCase()}`, entity: "Product", entityId: p.data.productId, meta: { qty: p.data.qty, balance: bal } }); refresh(); redirect(`/admin/inventory?${msg(`Stock updated. New balance: ${bal}`)}`); }
  catch (e) { if (e instanceof InventoryError) redirect(`/admin/inventory?${msg(e.message, "err")}`); throw e; }
}