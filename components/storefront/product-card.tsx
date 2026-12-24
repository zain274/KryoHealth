import Link from "next/link";
import { FileText } from "lucide-react";
import type { ProductCard as P } from "@/lib/services/catalog";
import { money } from "@/lib/utils";
import { ProductImage } from "./product-image";
import { Stars } from "./stars";
import { AddToCartButton, WishlistButton } from "./product-buttons";
import { QuickView } from "./quick-view";

export function ProductCard({ p, wished }: { p: P; wished: boolean }) {
  return (
    <article className="card group relative flex min-w-0 flex-col overflow-hidden hover:-translate-y-0.5 hover:border-secondary/30 hover:shadow-lift">
      {p.discount > 0 && (
        <span className="absolute left-2 top-2 z-10 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-white shadow-sm sm:left-3 sm:top-3 sm:px-2.5 sm:text-[11px]">
          -{p.discount}%
        </span>
      )}
      <div className="absolute right-1 top-1 z-10 sm:right-1.5 sm:top-1.5">
        <WishlistButton productId={p.id} initial={wished} />
      </div>
      <Link href={`/product/${p.slug}`} className="block bg-white p-2 sm:p-3" aria-label={p.name}>
        <ProductImage src={p.image} alt={p.name} className="aspect-[4/3] bg-white transition-transform duration-300 group-hover:scale-[1.03]" />
      </Link>
      <div className="flex flex-1 flex-col gap-1 border-t border-line/60 p-2.5 sm:p-4">
        <Link href={`/product/${p.slug}`} className="line-clamp-2 text-xs font-bold text-primary transition hover:text-secondary sm:text-sm">
          {p.name}
        </Link>
        {p.subtitle && <p className="line-clamp-1 text-[11px] text-ink/55 sm:text-xs">{p.subtitle}</p>}
        {p.brand && <span className="text-[11px] font-semibold text-secondary sm:text-xs">{p.brand}</span>}
        <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          <span className="text-sm font-extrabold text-secondary sm:text-base">{money(p.price)}</span>
          {p.discount > 0 && <s className="text-[11px] text-ink/45 sm:text-xs">{money(p.regular)}</s>}
        </div>
        <div className="mt-0.5">
          <Stars value={p.rating} count={p.ratingCount} />
        </div>
        {p.rx && (
          <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 sm:text-[11px]">
            <FileText className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden />
            <span className="truncate">Prescription required</span>
          </span>
        )}
        <div className="mt-auto flex items-center gap-1.5 pt-2.5 sm:gap-2 sm:pt-3">
          <AddToCartButton
            productId={p.id}
            disabled={!p.inStock}
            className="flex-1 !min-h-[38px] !rounded-xl !px-2 !text-[11px] sm:!min-h-[40px] sm:!px-3 sm:!text-xs"
          />
          <div className="hidden sm:block">
            <QuickView slug={p.slug} />
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items, wished, wide }: { items: P[]; wished: Set<string>; wide?: boolean }) {
  return (
    <div className={wide ? "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5" : "grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4"}>
      {items.map((p) => (
        <ProductCard key={p.id} p={p} wished={wished.has(p.id)} />
      ))}
    </div>
  );
}
