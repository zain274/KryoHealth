export async function saveProductAction(_: FormState, f: FormData): Promise<FormState> {
  const id = String(f.get("id") ?? "") || null;
  const user = await requirePermission(id ? "products.update" : "products.create");
  const r = await readProduct(f); if (r.err) return r.err;
  const { data: d, images, specs } = r;
  const dup = await prisma.product.findFirst({ where: { id: id ? { not: id } : undefined, OR: [{ sku: d.sku }, ...(d.barcode ? [{ barcode: d.barcode }] : [])] } });
  if (dup) return { error: "Fix the highlighted fields.", fieldErrors: { [dup.sku === d.sku ? "sku" : "barcode"]: ["Already used by another product"] } };
  if (d.subcategoryId) { const sub = await prisma.category.findFirst({ where: { id: d.subcategoryId, parentId: d.categoryId } }); if (!sub) return { fieldErrors: { subcategoryId: ["Not a subcategory of the chosen category"] } }; }
  const slug = d.slug ? slugify(d.slug) : await uniqueSlug(d.name, async (s) => !!(await prisma.product.findFirst({ where: { slug: s, id: id ? { not: id } : undefined } })));
  if (d.slug && (await prisma.product.findFirst({ where: { slug, id: id ? { not: id } : undefined } }))) return { fieldErrors: { slug: ["Slug already in use"] } };

  const data = {
    name: d.name, slug, sku: d.sku, barcode: d.barcode ?? null, categoryId: d.categoryId, subcategoryId: d.subcategoryId ?? null, brandId: d.brandId ?? null, taxRateId: d.taxRateId ?? null,
    shortDescription: d.shortDescription ?? null, description: d.description ?? null, ingredients: d.ingredients ?? null, usageInfo: d.usageInfo ?? null,
    regularPrice: D(d.regularPrice), salePrice: d.salePrice != null ? D(d.salePrice) : null, costPrice: d.costPrice != null ? D(d.costPrice) : null, weightGrams: d.weightGrams ?? null,
    status: d.status, isFeatured: d.isFeatured, isBestSeller: d.isBestSeller, isNewArrival: d.isNewArrival, prescriptionRequired: d.prescriptionRequired,
    tags: d.tags ? d.tags.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 30) : Prisma.JsonNull, expiryDate: d.expiryDate ?? null, batchInfo: d.batchInfo ?? null,
  };
  const imgs = images.map((url, i) => ({ url, sortOrder: i, isPrimary: i === 0, alt: d.name }));
  try {
    const pid = await prisma.$transaction(async (tx) => {
      if (!id) {
        const p = await tx.product.create({ data: { ...data, images: { create: imgs }, specifications: { create: specs.map((s, i) => ({ ...s, sortOrder: i })) }, inventory: { create: { quantity: 0, minStockAlert: d.minStock } } } });
        if (d.stock > 0) await applyStock(tx, { productId: p.id, type: "STOCK_IN", qty: d.stock, note: "Initial stock", userId: user.id });
        return p.id;
      }
      await tx.product.update({ where: { id }, data });
      await tx.productImage.deleteMany({ where: { productId: id } }); await tx.productImage.createMany({ data: imgs.map((x) => ({ ...x, productId: id })) });
      await tx.productSpecification.deleteMany({ where: { productId: id } }); await tx.productSpecification.createMany({ data: specs.map((s, i) => ({ ...s, productId: id, sortOrder: i })) });
      await tx.inventory.upsert({ where: { productId: id }, update: { minStockAlert: d.minStock }, create: { productId: id, quantity: 0, minStockAlert: d.minStock } });
      const cur = await tx.inventory.findUniqueOrThrow({ where: { productId: id } });
      if (cur.quantity !== d.stock) await applyStock(tx, { productId: id, type: "ADJUSTMENT", qty: d.stock, note: "Edited on product form", userId: user.id });
      return id;
    }, { timeout: 20_000, maxWait: 10_000 });
    await audit({ userId: user.id, action: id ? "product.update" : "product.create", entity: "Product", entityId: pid, meta: { sku: d.sku, price: d.regularPrice } });
    refresh();
    if (!id) redirect(`/admin/products/${pid}?${msg("Product created")}`);
    return { success: "Product saved. The storefront is updated." };
  } catch (e) {
    if (e instanceof InventoryError) return { error: e.message };
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    console.error(e); return { error: `Couldn't save the product: ${(e as Error).message}` };
  }
}
```[cite: 21]
