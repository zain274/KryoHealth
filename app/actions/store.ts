"use server";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getOrCreateCart } from "@/lib/services/cart";
import { computeTotals, linesFromCart } from "@/lib/services/pricing";
import { createOrder, OrderError } from "@/lib/services/order.service";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { passwordRule } from "@/lib/validations/auth";
import { addressSchema, checkoutSchema, newsletterSchema, profileSchema, reviewSchema, trackSchema } from "@/lib/validations/store";
import type { FormState } from "@/lib/auth/types";

export type Result = { ok: boolean; message?: string; needsLogin?: boolean };
const ip = () => headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
const flat = (e: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }): FormState => ({ fieldErrors: e.flatten().fieldErrors });
const refresh = () => revalidatePath("/", "layout");

// ---------- cart ----------
export async function addToCart(productId: string, quantity = 1): Promise<Result> {
  const qty = Math.max(1, Math.min(99, Math.floor(quantity)));
  const p = await prisma.product.findFirst({ where: { id: productId, status: "ACTIVE", deletedAt: null }, include: { inventory: true } });
  if (!p) return { ok: false, message: "This product is unavailable." };
  const cart = await getOrCreateCart();
  const have = cart.items.find((i) => i.productId === productId)?.quantity ?? 0;
  const stock = p.inventory?.quantity ?? 0;
  if (have + qty > stock) return { ok: false, message: stock ? `Only ${stock} in stock.` : "Out of stock." };
  await prisma.cartItem.upsert({ where: { cartId_productId: { cartId: cart.id, productId } }, update: { quantity: have + qty }, create: { cartId: cart.id, productId, quantity: qty } });
  refresh();
  return { ok: true, message: "Added to cart" };
}
export async function updateCartQty(productId: string, quantity: number): Promise<Result> {
  const cart = await getOrCreateCart();
  const item = cart.items.find((i) => i.productId === productId);
  if (!item) return { ok: false };
  if (quantity <= 0) await prisma.cartItem.delete({ where: { id: item.id } });
  else {
    const stock = item.product.inventory?.quantity ?? 0;
    if (quantity > stock) return { ok: false, message: `Only ${stock} in stock.` };
    await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: Math.min(99, quantity) } });
  }
  refresh(); return { ok: true };
}
export const removeFromCart = (productId: string) => updateCartQty(productId, 0);

export async function applyCoupon(code: string): Promise<Result> {
  const cart = await getOrCreateCart(); const u = await getCurrentUser();
  const t = await computeTotals(linesFromCart(cart), code, u?.id ?? null);
  if (t.couponError) return { ok: false, message: t.couponError };
  await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: t.couponCode } });
  refresh(); return { ok: true, message: "Coupon applied" };
}
export async function removeCoupon(): Promise<Result> {
  const cart = await getOrCreateCart();
  await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } }); refresh(); return { ok: true };
}

// ---------- wishlist ----------
export async function toggleWishlist(productId: string): Promise<Result & { added?: boolean }> {
  const u = await getCurrentUser();
  if (!u) return { ok: false, needsLogin: true };
  const w = await prisma.wishlist.upsert({ where: { userId: u.id }, update: {}, create: { userId: u.id } });
  const ex = await prisma.wishlistItem.findUnique({ where: { wishlistId_productId: { wishlistId: w.id, productId } } });
  if (ex) await prisma.wishlistItem.delete({ where: { id: ex.id } }); else await prisma.wishlistItem.create({ data: { wishlistId: w.id, productId } });
  revalidatePath("/wishlist"); return { ok: true, added: !ex, message: ex ? "Removed from wishlist" : "Saved to wishlist" };
}
export async function clearWishlist(): Promise<Result> {
  const u = await getCurrentUser(); if (!u) return { ok: false, needsLogin: true };
  await prisma.wishlistItem.deleteMany({ where: { wishlist: { userId: u.id } } }); revalidatePath("/wishlist"); return { ok: true, message: "Wishlist cleared" };
}

// ---------- checkout ----------
export async function placeOrderAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await getCurrentUser();
  if (!u) redirect("/login?next=/checkout");
  const p = checkoutSchema.safeParse(Object.fromEntries(f.entries()));
  if (!p.success) return flat(p.error);
  const rl = rateLimit(`order:${u.id}`, 10, 60 * 60_000);
  if (!rl.ok) return { error: "Too many orders. Please try again later." };
  let number: string;
  try { number = (await createOrder(u.id, p.data)).orderNumber; }
  catch (e) { if (e instanceof OrderError) return { error: e.message }; console.error(e); return { error: "We couldn't place your order. Please try again." }; }
  await audit({ userId: u.id, action: "order.create", entity: "Order", entityId: number });
  cookies().set("kh_last_order", number, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 3600 });
  refresh();
  redirect(`/order-confirmation/${number}`);
}

// ---------- engagement ----------
export async function subscribeNewsletter(_: FormState, f: FormData): Promise<FormState> {
  const p = newsletterSchema.safeParse(Object.fromEntries(f.entries()));
  if (!p.success) return flat(p.error);
  if (!rateLimit(`news:${ip()}`, 5, 3600_000).ok) return { error: "Too many attempts." };
  await prisma.newsletter.upsert({ where: { email: p.data.email }, update: { isActive: true }, create: { email: p.data.email } });
  return { success: "Thanks for subscribing!" };
}
export async function submitReview(_: FormState, f: FormData): Promise<FormState> {
  const u = await getCurrentUser(); if (!u) return { error: "Please log in to write a review." };
  const p = reviewSchema.safeParse(Object.fromEntries(f.entries())); if (!p.success) return flat(p.error);
  const bought = await prisma.orderItem.findFirst({ where: { productId: p.data.productId, order: { userId: u.id, status: { notIn: ["CANCELLED", "REFUNDED"] } } } });
  if (!bought) return { error: "Only customers who purchased this product can review it." };
  await prisma.review.upsert({ where: { productId_userId: { productId: p.data.productId, userId: u.id } },
    update: { rating: p.data.rating, title: p.data.title, body: p.data.body, status: "PENDING" }, create: { ...p.data, userId: u.id } });
  return { success: "Thanks! Your review will appear after moderation." };
}
export async function trackOrderAction(_: FormState, f: FormData): Promise<FormState & { order?: { number: string; status: string; history: { status: string; at: string }[]; total: number; placed: string } }> {
  const p = trackSchema.safeParse(Object.fromEntries(f.entries())); if (!p.success) return flat(p.error);
  const rl = rateLimit(`track:${ip()}`, 10, 15 * 60_000); if (!rl.ok) return { error: "Too many lookups. Try again shortly." };
  const c = p.data.contact.toLowerCase(), digits = p.data.contact.replace(/\D/g, "");
  const o = await prisma.order.findUnique({ where: { orderNumber: p.data.orderNumber } });
  const match = o && (o.email.toLowerCase() === c || (digits.length >= 7 && o.phone.replace(/\D/g, "") === digits));
  if (!o || !match) return { error: "We couldn't find an order matching those details." };
  return { order: { number: o.orderNumber, status: o.status, history: (o.statusHistory as { status: string; at: string }[]) ?? [], total: Number(o.grandTotal), placed: o.createdAt.toISOString() } };
}

// ---------- account ----------
export async function saveAddress(_: FormState, f: FormData): Promise<FormState> {
  const u = await getCurrentUser(); if (!u) return { error: "Please log in." };
  const p = addressSchema.safeParse(Object.fromEntries(f.entries())); if (!p.success) return flat(p.error);
  const first = (await prisma.address.count({ where: { userId: u.id } })) === 0;
  await prisma.address.create({ data: { ...p.data, userId: u.id, isDefault: first } });
  revalidatePath("/account/addresses"); return { success: "Address saved." };
}
export async function deleteAddress(id: string) {
  const u = await getCurrentUser(); if (!u) return;
  await prisma.address.deleteMany({ where: { id, userId: u.id } }); revalidatePath("/account/addresses");
}
export async function setDefaultAddress(id: string) {
  const u = await getCurrentUser(); if (!u) return;
  await prisma.$transaction([prisma.address.updateMany({ where: { userId: u.id }, data: { isDefault: false } }), prisma.address.updateMany({ where: { id, userId: u.id }, data: { isDefault: true } })]);
  revalidatePath("/account/addresses");
}
export async function updateProfile(_: FormState, f: FormData): Promise<FormState> {
  const u = await getCurrentUser(); if (!u) return { error: "Please log in." };
  const p = profileSchema.safeParse(Object.fromEntries(f.entries())); if (!p.success) return flat(p.error);
  await prisma.user.update({ where: { id: u.id }, data: { name: p.data.name, phone: p.data.phone || null } });
  revalidatePath("/account", "layout"); return { success: "Profile updated." };
}
export async function changePassword(_: FormState, f: FormData): Promise<FormState> {
  const u = await getCurrentUser(); if (!u) return { error: "Please log in." };
  const cur = String(f.get("current") ?? ""), next = passwordRule.safeParse(f.get("password"));
  if (!next.success) return { fieldErrors: { password: next.error.flatten().formErrors } };
  if (next.data !== f.get("confirmPassword")) return { fieldErrors: { confirmPassword: ["Passwords do not match"] } };
  if (!rateLimit(`chpw:${u.id}`, 5, 15 * 60_000).ok) return { error: "Too many attempts." };
  const row = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
  if (!(await bcrypt.compare(cur, row.passwordHash))) return { fieldErrors: { current: ["Current password is incorrect"] } };
  const passwordHash = await bcrypt.hash(next.data, 12);
  await prisma.user.update({ where: { id: u.id }, data: { passwordHash } });
  // Re-issue this device's session (all other sessions are invalidated by the new password fingerprint).
  const { createSession } = await import("@/lib/auth/session"); await createSession({ id: u.id, roleKey: u.roleKey, passwordHash });
  await audit({ userId: u.id, action: "password.change", entity: "User", entityId: u.id });
  return { success: "Password changed. Other devices were signed out." };
}
export async function markNotificationsRead() {
  const u = await getCurrentUser(); if (!u) return;
  await prisma.notification.updateMany({ where: { userId: u.id, isRead: false }, data: { isRead: true } }); revalidatePath("/account/notifications");
}

export async function reportReview(id: string) {
  if (!rateLimit(`rr:${ip()}`, 10, 3600_000).ok) return;
  await prisma.review.updateMany({ where: { id, status: "APPROVED" }, data: { reported: true } });
}
