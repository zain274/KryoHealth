import Link from "next/link";
import { Heart } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { toCard } from "@/lib/services/catalog";
import { ProductImage } from "@/components/storefront/product-image";
import { AddToCartButton, WishlistButton } from "@/components/storefront/product-buttons";
import { ClearWishlist } from "@/components/storefront/clear-wishlist";
import { money } from "@/lib/utils";
export const metadata = { title: "Wishlist" };
export const dynamic = "force-dynamic";

export default async function Wishlist() {
  const u = await requireUser("/wishlist");
  const rows = await prisma.wishlistItem.findMany({ where: { wishlist: { userId: u.id }, product: { status: "ACTIVE", deletedAt: null } }, orderBy: { createdAt: "desc" },
    include: { product: { include: { brand: true, inventory: true, images: { take: 1 } } } } });
  const items = rows.map((r) => toCard(r.product));
  return (
    <main className="container max-w-3xl py-6"><h1 className="text-2xl">My Wishlist</h1><p className="mb-5 text-sm text-ink/70">{items.length} item{items.length !== 1 && "s"}</p>
      {!items.length ? <div className="card grid place-items-center p-12 text-center"><Heart className="h-12 w-12 text-secondary/40" aria-hidden /><p className="mt-3 text-sm">Your wishlist is empty.</p><Link href="/shop" className="btn-primary mt-4">Browse products</Link></div> : (
        <><ul className="space-y-3">{items.map((p) => (
          <li key={p.id} className="card flex items-center gap-3 p-3"><Link href={`/product/${p.slug}`} className="w-20 shrink-0"><ProductImage src={p.image} alt={p.name} sizes="80px" className="rounded-xl" /></Link>
            <div className="min-w-0 flex-1"><Link href={`/product/${p.slug}`} className="line-clamp-2 text-sm font-semibold text-primary">{p.name}</Link><p className="font-bold text-secondary">{money(p.price)}</p><p className={`text-xs ${p.inStock ? "text-accent" : "text-red-600"}`}>{p.inStock ? "In stock" : "Out of stock"}</p></div>
            <AddToCartButton productId={p.id} disabled={!p.inStock} className="!w-auto" /><WishlistButton productId={p.id} initial /></li>))}</ul>
          <div className="mt-5 text-center"><ClearWishlist /></div></>)}</main>
  );
}
