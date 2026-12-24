import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { peekCart } from "@/lib/services/cart";
import { computeTotals, linesFromCart } from "@/lib/services/pricing";
import { getCurrentUser } from "@/lib/auth";
import { CartLines, CouponBox, type CartLine } from "@/components/storefront/cart-view";
import { OrderSummary } from "@/components/storefront/order-summary";
export const metadata = { title: "Cart" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const [cart, user] = await Promise.all([peekCart(), getCurrentUser()]);
  if (!cart?.items.length) return (
    <main className="container grid place-items-center py-20 text-center"><ShoppingBag className="h-14 w-14 text-secondary/40" aria-hidden />
      <h1 className="mt-4 text-2xl">Your cart is empty</h1><Link href="/shop" className="btn-primary mt-5">Continue Shopping</Link></main>);
  const t = await computeTotals(linesFromCart(cart), cart.couponCode, user?.id ?? null);
  const lines: CartLine[] = cart.items.map((i) => ({ productId: i.productId, slug: i.product.slug, name: i.product.name, image: i.product.images[0]?.url ?? null,
    price: t.lines.find((l) => l.productId === i.productId)!.unitPrice, qty: i.quantity, stock: i.product.inventory?.quantity ?? 0 }));
  return (
    <main className="container py-6"><h1 className="mb-5 text-2xl">Cart</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="card p-4"><CartLines lines={lines} /><Link href="/shop" className="mt-2 inline-flex min-h-[44px] items-center text-sm font-semibold text-secondary">← Continue Shopping</Link></div>
        <OrderSummary t={t}><CouponBox applied={cart.couponCode && !t.couponError ? t.couponCode : null} error={t.couponError} />
          <Link href="/checkout" className="btn-primary w-full">Proceed to Checkout</Link></OrderSummary>
      </div></main>
  );
}
