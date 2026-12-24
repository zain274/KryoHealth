import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const GUEST = "kh_cart";
const cartInclude = { items: { include: { product: { include: { inventory: true, taxRate: true, category: true, images: { take: 1, orderBy: { isPrimary: "desc" as const } } } } }, orderBy: { id: "asc" as const } } };

/** Logged-in: cart by user (guest cart merged in). Guest: cart by httpOnly cookie. Server actions only (sets cookies). */
export async function getOrCreateCart() {
  const user = await getCurrentUser();
  const jar = cookies();
  const sid = jar.get(GUEST)?.value;
  if (user) {
    let cart = await prisma.cart.findUnique({ where: { userId: user.id }, include: cartInclude });
    const guest = sid ? await prisma.cart.findUnique({ where: { sessionId: sid }, include: { items: true } }) : null;
    if (!cart) cart = await prisma.cart.create({ data: { userId: user.id }, include: cartInclude });
    if (guest && guest.id !== cart.id) {
      for (const it of guest.items) {
        await prisma.cartItem.upsert({
          where: { cartId_productId: { cartId: cart.id, productId: it.productId } },
          update: { quantity: { increment: it.quantity } }, create: { cartId: cart.id, productId: it.productId, variantId: it.variantId, quantity: it.quantity },
        }).catch(() => null);
      }
      await prisma.cart.delete({ where: { id: guest.id } });
      jar.delete(GUEST);
      cart = await prisma.cart.findUniqueOrThrow({ where: { id: cart.id }, include: cartInclude });
    }
    return cart;
  }
  if (sid) { const c = await prisma.cart.findUnique({ where: { sessionId: sid }, include: cartInclude }); if (c) return c; }
  const id = randomBytes(24).toString("hex");
  jar.set(GUEST, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return prisma.cart.create({ data: { sessionId: id }, include: cartInclude });
}

/** Read-only variant for rendering (no cookie writes, no creation). */
export async function peekCart() {
  const user = await getCurrentUser();
  const sid = cookies().get(GUEST)?.value;
  if (user) return prisma.cart.findUnique({ where: { userId: user.id }, include: cartInclude });
  return sid ? prisma.cart.findUnique({ where: { sessionId: sid }, include: cartInclude }) : null;
}
export type CartWithItems = NonNullable<Awaited<ReturnType<typeof peekCart>>>;
export async function cartCount() { const c = await peekCart(); return c?.items.reduce((n, i) => n + i.quantity, 0) ?? 0; }
