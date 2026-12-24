import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type ProductCard = {
  id: string; slug: string; name: string; brand: string | null; price: number; regular: number;
  discount: number; rating: number; ratingCount: number; image: string | null; inStock: boolean; stock: number; rx: boolean; subtitle: string | null;
};

const cardInclude = { brand: true, images: { orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }], take: 1 }, inventory: true };
type CardRow = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export function toCard(p: CardRow): ProductCard {
  const regular = Number(p.regularPrice), sale = p.salePrice != null ? Number(p.salePrice) : null;
  const price = sale != null && sale < regular ? sale : regular;
  const stock = p.inventory?.quantity ?? 0;
  return {
    id: p.id, slug: p.slug, name: p.name, brand: p.brand?.name ?? null, price, regular,
    discount: price < regular ? Math.round((1 - price / regular) * 100) : 0,
    rating: Number(p.ratingAvg), ratingCount: p.ratingCount, image: p.images[0]?.url ?? null,
    inStock: stock > 0, stock, rx: p.prescriptionRequired, subtitle: p.shortDescription,
  };
}
const live: Prisma.ProductWhereInput = { status: "ACTIVE", deletedAt: null, category: { isActive: true, deletedAt: null } };

export async function getCategories() {
  const [cats, counts] = await Promise.all([
    prisma.category.findMany({ where: { isActive: true, deletedAt: null, parentId: null }, orderBy: { sortOrder: "asc" } }),
    prisma.product.groupBy({ by: ["categoryId"], where: live, _count: { _all: true } }),
  ]);
  const m = new Map(counts.map((c) => [c.categoryId, c._count._all]));
  return cats.map((c) => ({ ...c, count: m.get(c.id) ?? 0 }));
}

async function cards(where: Prisma.ProductWhereInput, orderBy: Prisma.ProductOrderByWithRelationInput, take = 8) {
  return (await prisma.product.findMany({ where: { ...live, ...where }, orderBy, take, include: cardInclude })).map(toCard);
}

export async function getHomeData() {
  const [categories, featured, bestSellers, newArrivals, offers, banners, reviews] = await Promise.all([
    getCategories(),
    cards({ isFeatured: true }, { createdAt: "desc" }),
    cards({ isBestSeller: true }, { soldCount: "desc" }),
    cards({ isNewArrival: true }, { createdAt: "desc" }),
    prisma.product.findMany({ where: { ...live, salePrice: { not: null } }, orderBy: { updatedAt: "desc" }, take: 24, include: cardInclude })
      .then((r) => r.map(toCard).filter((c) => c.discount > 0).sort((a, b) => b.discount - a.discount).slice(0, 4)),
    prisma.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, take: 1 }),
    prisma.review.findMany({ where: { status: "APPROVED", body: { not: null } }, orderBy: { createdAt: "desc" }, take: 3, include: { user: { select: { name: true } } } }),
  ]);
  return { categories, featured, bestSellers, newArrivals, offers, banner: banners[0] ?? null, reviews };
}

export type ShopParams = {
  q?: string; category?: string[]; brand?: string[]; min?: number; max?: number; rating?: number;
  inStock?: boolean; onSale?: boolean; sort?: string; page?: number; per?: number;
};

export async function listProducts(p: ShopParams) {
  const per = [12, 24, 48].includes(p.per ?? 0) ? (p.per as number) : 12;
  const page = Math.max(1, p.page ?? 1);
  const and: Prisma.ProductWhereInput[] = [];
  if (p.q) and.push({ OR: [{ name: { contains: p.q } }, { sku: { contains: p.q } }, { shortDescription: { contains: p.q } }, { brand: { name: { contains: p.q } } }] });
  if (p.category?.length) and.push({ category: { slug: { in: p.category } } });
  if (p.brand?.length) and.push({ brand: { slug: { in: p.brand } } });
  if (p.rating) and.push({ ratingAvg: { gte: p.rating } });
  if (p.inStock) and.push({ inventory: { is: { quantity: { gt: 0 } } } });
  if (p.onSale) and.push({ salePrice: { not: null } });
  const where: Prisma.ProductWhereInput = { ...live, AND: and };
  const orderBy: Prisma.ProductOrderByWithRelationInput =
    p.sort === "price_asc" ? { regularPrice: "asc" } : p.sort === "price_desc" ? { regularPrice: "desc" }
    : p.sort === "best" ? { soldCount: "desc" } : p.sort === "rating" ? { ratingAvg: "desc" } : { createdAt: "desc" };
  // Effective-price range / discount filters are applied in memory on the page window only when requested.
  const needsPost = p.min != null || p.max != null;
  if (!needsPost) {
    const [total, rows] = await Promise.all([prisma.product.count({ where }), prisma.product.findMany({ where, orderBy, skip: (page - 1) * per, take: per, include: cardInclude })]);
    return { items: rows.map(toCard), total, page, per, pages: Math.max(1, Math.ceil(total / per)) };
  }
  const all = (await prisma.product.findMany({ where, orderBy, include: cardInclude })).map(toCard)
    .filter((c) => (p.min == null || c.price >= p.min) && (p.max == null || c.price <= p.max));
  return { items: all.slice((page - 1) * per, page * per), total: all.length, page, per, pages: Math.max(1, Math.ceil(all.length / per)) };
}

export async function getFacets() {
  const [brands, counts] = await Promise.all([
    prisma.brand.findMany({ where: { isActive: true, deletedAt: null }, orderBy: { name: "asc" } }),
    prisma.product.groupBy({ by: ["brandId"], where: live, _count: { _all: true } }),
  ]);
  const m = new Map(counts.map((c) => [c.brandId, c._count._all]));
  return brands.map((b) => ({ slug: b.slug, name: b.name, count: m.get(b.id) ?? 0 })).filter((b) => b.count > 0);
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, ...live },
    include: { brand: true, category: true, images: { orderBy: { sortOrder: "asc" } }, specifications: { orderBy: { sortOrder: "asc" } }, inventory: true,
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { name: true } } } } },
  });
}
export const getRelated = (categoryId: string, excludeId: string) => cards({ categoryId, id: { not: excludeId } }, { soldCount: "desc" }, 4);
export async function getBySlugs(slugs: string[]) {
  if (!slugs.length) return [];
  const rows = (await prisma.product.findMany({ where: { ...live, slug: { in: slugs } }, include: cardInclude })).map(toCard);
  return slugs.map((s) => rows.find((r) => r.slug === s)).filter(Boolean) as ProductCard[];
}
