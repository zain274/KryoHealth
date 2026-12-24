import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
export async function getWishedIds(): Promise<Set<string>> {
  const u = await getCurrentUser(); if (!u) return new Set();
  const items = await prisma.wishlistItem.findMany({ where: { wishlist: { userId: u.id } }, select: { productId: true } });
  return new Set(items.map((i) => i.productId));
}
