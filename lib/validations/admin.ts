import { z } from "zod";
import { IMAGE_URL } from "@/lib/storage";

const blank = (v: unknown) => (v === "" || v == null ? undefined : v);
const ostr = (max: number) => z.preprocess(blank, z.string().trim().max(max).optional());
const onum = z.preprocess(blank, z.coerce.number().min(0).max(99_999_999).optional());
const oint = z.preprocess(blank, z.coerce.number().int().min(0).max(1_000_000).optional());
const bool = z.preprocess((v) => v === "on" || v === "true", z.boolean());
const odate = z.preprocess(blank, z.coerce.date().optional());
export const imageUrl = z.string().regex(IMAGE_URL, "Invalid image URL");

export const productSchema = z.object({
  name: z.string().trim().min(2, "Enter a product name").max(200),
  slug: ostr(220), sku: z.string().trim().min(2, "Enter a SKU").max(60), barcode: ostr(60),
  categoryId: z.string().min(1, "Choose a category"), subcategoryId: ostr(40), brandId: ostr(40), taxRateId: ostr(40),
  shortDescription: ostr(500), description: ostr(20000), ingredients: ostr(5000), usageInfo: ostr(5000),
  regularPrice: z.coerce.number({ invalid_type_error: "Enter a price" }).min(0).max(99_999_999),
  salePrice: onum, costPrice: onum, weightGrams: oint,
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE"]),
  isFeatured: bool, isBestSeller: bool, isNewArrival: bool, prescriptionRequired: bool,
  tags: ostr(500), expiryDate: odate, batchInfo: ostr(200),
  stock: z.preprocess(blank, z.coerce.number().int().min(0).max(1_000_000).default(0)),
  minStock: z.preprocess(blank, z.coerce.number().int().min(0).max(100_000).default(10)),
}).refine((d) => d.salePrice == null || d.salePrice < d.regularPrice, { path: ["salePrice"], message: "Sale price must be lower than the regular price" });

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(100), slug: ostr(120), description: ostr(1000), icon: ostr(40),
  parentId: ostr(40), sortOrder: z.preprocess(blank, z.coerce.number().int().min(0).max(9999).default(0)), isActive: bool,
});
export const brandSchema = z.object({ name: z.string().trim().min(2, "Enter a name").max(100), slug: ostr(120), description: ostr(1000), isActive: bool });
export const stockSchema = z.object({
  productId: z.string().min(1), type: z.enum(["STOCK_IN", "STOCK_OUT", "ADJUSTMENT"]),
  qty: z.coerce.number().int().min(0).max(1_000_000), batchNumber: ostr(60), expiryDate: odate, note: ostr(300),
});
export const fd = (f: FormData) => Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string"));

export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "3 to 30 letters, numbers, - or _"),
  description: ostr(200), type: z.enum(["PERCENTAGE", "FIXED", "FREE_SHIPPING"]),
  value: onum, minOrderAmount: onum, maxDiscount: onum, startsAt: odate, expiresAt: odate, usageLimit: oint, usagePerCustomer: oint, isActive: bool,
}).superRefine((d, ctx) => {
  if (d.type === "PERCENTAGE" && !(d.value && d.value > 0 && d.value <= 100)) ctx.addIssue({ code: "custom", path: ["value"], message: "Enter a percentage from 1 to 100" });
  if (d.type === "FIXED" && !(d.value && d.value > 0)) ctx.addIssue({ code: "custom", path: ["value"], message: "Enter an amount above 0" });
  if (d.startsAt && d.expiresAt && d.expiresAt < d.startsAt) ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "Must not be before the start date" });
});
export const customerSchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email().max(190), phone: ostr(20) });

const link = z.preprocess(blank, z.string().trim().max(300).refine((v) => /^\/(?!\/)/.test(v) || /^https:\/\//.test(v), "Use a path like /shop or an https:// URL").optional());
export const bannerSchema = z.object({ heading: z.string().trim().min(2, "Enter a heading").max(120), description: ostr(300), buttonText: ostr(40), buttonLink: link, sortOrder: z.preprocess(blank, z.coerce.number().int().min(0).max(999).default(0)), isActive: bool });
export const pageSchema = z.object({ title: z.string().trim().min(2).max(150), slug: ostr(120), content: z.string().max(200_000), status: z.enum(["DRAFT", "PUBLISHED"]), seoTitle: ostr(160), metaDescription: ostr(320) });
export const blogSchema = z.object({ title: z.string().trim().min(2).max(200), slug: ostr(200), excerpt: ostr(500), content: z.string().max(300_000), categoryId: ostr(40), tags: ostr(300), status: z.enum(["DRAFT", "PUBLISHED"]), seoTitle: ostr(160), metaDescription: ostr(320) });
export const taxSchema = z.object({ name: z.string().trim().min(2).max(80), taxClass: z.string().trim().min(2).max(40).default("standard"), rate: z.coerce.number().min(0).max(100), region: ostr(80), isActive: bool });
export const supplierSchema = z.object({ name: z.string().trim().min(2).max(120), contact: ostr(100), email: z.preprocess(blank, z.string().trim().toLowerCase().email().max(190).optional()), phone: ostr(30), address: ostr(500), isActive: bool });
export const zoneSchema = z.object({ name: z.string().trim().min(2).max(80), provinces: ostr(500), cities: ostr(1000), isActive: bool });
export const methodSchema = z.object({ zoneId: z.string().min(1), name: z.string().trim().min(2).max(80), charge: z.coerce.number().min(0).max(1_000_000), freeThreshold: onum, estimatedDaysMin: oint, estimatedDaysMax: oint, isActive: bool })
  .refine((d) => d.estimatedDaysMin == null || d.estimatedDaysMax == null || d.estimatedDaysMax >= d.estimatedDaysMin, { path: ["estimatedDaysMax"], message: "Max days must be at least min days" });
