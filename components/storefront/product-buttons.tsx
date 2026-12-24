"use client";
import { useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Heart, Loader2, Minus, Plus, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { addToCart, toggleWishlist } from "@/app/actions/store";
import { cn } from "@/lib/utils";

export function AddToCartButton({ productId, disabled, quantity = 1, buyNow, className, label }: { productId: string; disabled?: boolean; quantity?: number; buyNow?: boolean; className?: string; label?: string }) {
  const [pending, start] = useTransition(); const router = useRouter();
  return (
    <button type="button" disabled={disabled || pending} className={cn(buyNow ? "btn bg-primary text-white hover:bg-primary/90" : "btn-primary", "w-full", className)}
      onClick={() => start(async () => {
        const r = await addToCart(productId, quantity);
        if (!r.ok) return void toast.error(r.message ?? "Couldn't add to cart");
        if (buyNow) router.push("/checkout"); else toast.success(r.message ?? "Added to cart");
      })}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : !buyNow && <ShoppingCart className="h-4 w-4" aria-hidden />}
      {disabled ? "Out of stock" : label ?? (buyNow ? "Buy Now" : "Add to Cart")}
    </button>
  );
}

export function WishlistButton({ productId, initial, withLabel, className }: { productId: string; initial: boolean; withLabel?: boolean; className?: string }) {
  const [on, setOn] = useState(initial); const [pending, start] = useTransition(); const router = useRouter(); const path = usePathname();
  return (
    <button type="button" disabled={pending} aria-pressed={on} aria-label={on ? "Remove from wishlist" : "Add to wishlist"}
      className={cn("inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full text-primary transition hover:bg-surface", className)}
      onClick={() => start(async () => {
        const r = await toggleWishlist(productId);
        if (r.needsLogin) return void router.push(`/login?next=${encodeURIComponent(path)}`);
        if (r.ok) { setOn(!!r.added); toast.success(r.message!); }
      })}>
      <Heart className={cn("h-5 w-5", on && "fill-red-500 text-red-500")} aria-hidden />{withLabel && <span className="text-sm">{on ? "In wishlist" : "Add to Wishlist"}</span>}
    </button>
  );
}

export function QtyAdd({ productId, stock, rx }: { productId: string; stock: number; rx: boolean }) {
  const [q, setQ] = useState(1);
  const out = stock <= 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-xl border border-line" role="group" aria-label="Quantity">
          <button type="button" className="grid h-11 w-11 place-items-center" aria-label="Decrease" onClick={() => setQ((v) => Math.max(1, v - 1))}><Minus className="h-4 w-4" /></button>
          <span className="w-10 text-center text-sm font-semibold" aria-live="polite">{q}</span>
          <button type="button" className="grid h-11 w-11 place-items-center" aria-label="Increase" onClick={() => setQ((v) => Math.min(stock, v + 1))}><Plus className="h-4 w-4" /></button>
        </div>
        <AddToCartButton productId={productId} quantity={q} disabled={out} className="flex-1 sm:w-auto" />
      </div>
      <AddToCartButton productId={productId} quantity={q} disabled={out} buyNow />
      {rx && <p className="text-xs text-ink/70">Prescription required: checkout needs an approved prescription on your account.</p>}
    </div>
  );
}
