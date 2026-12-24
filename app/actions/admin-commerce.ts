"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { couponSchema, fd } from "@/lib/validations/admin";
import { msg } from "@/lib/admin-utils";
import type { FormState } from "@/lib/auth/types";

const skus = async (raw: string) => {
  const list = [...new Set(raw.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean))].slice(0, 200);
  const rows = await prisma.product.findMany({ where: { sku: { in: list } }, select: { id: true, sku: true } });
  return { ids: rows.map((r) => r.id), missing: list.filter((s) => !rows.some((r) => r.sku === s)) };
};
export async function saveCouponAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("coupons.manage"); const id = String(f.get("id") ?? "") || null;
  const p = couponSchema.safeParse(fd(f)); if (!p.success) return { error: "Please fix the highlighted fields.", fieldErrors: p.error.flatten().fieldErrors };
  const d = p.data;
  if (await prisma.coupon.findFirst({ where: { code: d.code, id: id ? { not: id } : undefined } })) return { fieldErrors: { code: ["This code already exists"] } };
  const [inc, exc] = await Promise.all([skus(String(f.get("productSkus") ?? "")), skus(String(f.get("excludedSkus") ?? ""))]);
  if (inc.missing.length || exc.missing.length) return { fieldErrors: { [inc.missing.length ? "productSkus" : "excludedSkus"]: [`Unknown SKU: ${[...inc.missing, ...exc.missing].slice(0, 3).join(", ")}`] } };
  const cats = f.getAll("categoryIds").map(String);
  const data = { code: d.code, description: d.description ?? null, type: d.type, value: new Prisma.Decimal(d.type === "FREE_SHIPPING" ? 0 : d.value ?? 0), minOrderAmount: d.minOrderAmount != null ? new Prisma.Decimal(d.minOrderAmount) : null,
    maxDiscount: d.maxDiscount != null ? new Prisma.Decimal(d.maxDiscount) : null, startsAt: d.startsAt ?? null, expiresAt: d.expiresAt ? new Date(+d.expiresAt + 86_399_000) : null, // valid through the end of that day
     usageLimit: d.usageLimit ?? null, usagePerCustomer: d.usagePerCustomer ?? null, isActive: d.isActive,
    categoryIds: cats.length ? cats : Prisma.JsonNull, productIds: inc.ids.length ? inc.ids : Prisma.JsonNull, excludedProductIds: exc.ids.length ? exc.ids : Prisma.JsonNull };
  const c = id ? await prisma.coupon.update({ where: { id }, data }) : await prisma.coupon.create({ data });
  await audit({ userId: u.id, action: id ? "coupon.update" : "coupon.create", entity: "Coupon", entityId: c.id, meta: { code: c.code } });
  if (!id) redirect(`/admin/coupons?${msg("Coupon created")}`);
  return { success: "Coupon saved." };
}
export async function toggleCouponAction(id: string) {
  const u = await requirePermission("coupons.manage"); const c = await prisma.coupon.findUniqueOrThrow({ where: { id } });
  await prisma.coupon.update({ where: { id }, data: { isActive: !c.isActive } }); await audit({ userId: u.id, action: c.isActive ? "coupon.deactivate" : "coupon.activate", entity: "Coupon", entityId: id });
  revalidatePath("/admin/coupons"); redirect(`/admin/coupons?${msg(c.isActive ? "Coupon deactivated" : "Coupon activated")}`);
}
export async function deleteCouponAction(id: string) {
  const u = await requirePermission("coupons.manage"); const used = await prisma.couponUsage.count({ where: { couponId: id } });
  if (used) { const c = await prisma.coupon.findUniqueOrThrow({ where: { id } }); await prisma.coupon.update({ where: { id }, data: { deletedAt: new Date(), isActive: false, code: `${c.code}~${Date.now().toString(36)}`.slice(0, 190) } }); }
  else await prisma.coupon.delete({ where: { id } });
  await audit({ userId: u.id, action: "coupon.delete", entity: "Coupon", entityId: id, meta: { archived: used > 0 } });
  redirect(`/admin/coupons?${msg(used ? "Coupon archived (it has usage history)" : "Coupon deleted")}`);
}

// ---------- reviews ----------
async function recalc(productId: string) {
  const a = await prisma.review.aggregate({ where: { productId, status: "APPROVED" }, _avg: { rating: true }, _count: { _all: true } });
  await prisma.product.update({ where: { id: productId }, data: { ratingAvg: new Prisma.Decimal(Math.round((a._avg.rating ?? 0) * 100) / 100), ratingCount: a._count._all } });
}
export async function moderateReviewAction(f: FormData) {
  const u = await requirePermission("reviews.moderate"); const id = String(f.get("id")), intent = String(f.get("intent"));
  const r = await prisma.review.findUnique({ where: { id } }); if (!r) redirect(`/admin/reviews?${msg("Review not found", "err")}`);
  if (intent === "approve") await prisma.review.update({ where: { id }, data: { status: "APPROVED", reported: false } });
  else if (intent === "reject") await prisma.review.update({ where: { id }, data: { status: "REJECTED" } });
  else if (intent === "flag") await prisma.review.update({ where: { id }, data: { reported: !r.reported } });
  else if (intent === "delete") await prisma.review.delete({ where: { id } });
  else redirect(`/admin/reviews?${msg("Unknown action", "err")}`);
  await recalc(r.productId); await audit({ userId: u.id, action: `review.${intent}`, entity: "Review", entityId: id }); revalidatePath("/", "layout");
  redirect(`/admin/reviews?${msg(`Review ${intent === "flag" ? "flag toggled" : intent + (intent.endsWith("e") ? "d" : "ed")}`)}`);
}
export async function replyReviewAction(f: FormData) {
  const u = await requirePermission("reviews.moderate"); const id = String(f.get("id")), reply = String(f.get("reply") ?? "").trim().slice(0, 1000);
  await prisma.review.update({ where: { id }, data: { reply: reply || null } }); await audit({ userId: u.id, action: "review.reply", entity: "Review", entityId: id }); revalidatePath("/", "layout");
  redirect(`/admin/reviews?${msg(reply ? "Reply saved" : "Reply removed")}`);
}
