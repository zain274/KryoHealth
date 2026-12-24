import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { Check, FileText } from "lucide-react";
import { getBySlugs, getProductBySlug, getRelated, toCard } from "@/lib/services/catalog";
import { getWishedIds } from "@/lib/services/wishlist";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/services/settings";
import { ProductImage } from "@/components/storefront/product-image";
import { Stars } from "@/components/storefront/stars";
import { QtyAdd, WishlistButton } from "@/components/storefront/product-buttons";
import { ProductGrid } from "@/components/storefront/product-card";
import { ReviewForm } from "@/components/storefront/review-form";
import { reportReview } from "@/app/actions/store";
import { TrackView } from "@/components/storefront/track-view";
import { money } from "@/lib/utils";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProductBySlug(params.slug);
  if (!p) return {};
  return { title: p.name, description: p.shortDescription ?? undefined, openGraph: { title: p.name, images: p.images[0] ? [p.images[0].url] : undefined } };
}

export default async function ProductPage({ params, searchParams }: { params: { slug: string }; searchParams: { tab?: string; img?: string } }) {
  const p = await getProductBySlug(params.slug);
  if (!p) notFound();
  const rv = decodeURIComponent(cookies().get("kh_rv")?.value ?? "").split(",").filter((s) => s && s !== p.slug).slice(0, 4);
  const [related, recent, wished, user, st] = await Promise.all([getRelated(p.categoryId, p.id), getBySlugs(rv), getWishedIds(), getCurrentUser(), getSettings()]);
  const c = toCard(p), tab = ["specs", "reviews"].includes(searchParams.tab ?? "") ? searchParams.tab! : "desc";
  const img = p.images[Math.min(Number(searchParams.img ?? 0) || 0, Math.max(0, p.images.length - 1))];
  const tabs = [["desc", "Description"], ["specs", "Specifications"], ["reviews", `Reviews (${p.reviews.length})`]] as const;
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined, image: p.images.map((i) => i.url), description: p.shortDescription ?? undefined,
    offers: { "@type": "Offer", priceCurrency: st["site.currency"], price: c.price, availability: c.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
    aggregateRating: p.ratingCount ? { "@type": "AggregateRating", ratingValue: c.rating, reviewCount: p.ratingCount } : undefined };
  return (
    <main className="container py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <TrackView slug={p.slug} />
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-ink/60"><Link href="/">Home</Link> / <Link href={`/shop?category=${p.category.slug}`}>{p.category.name}</Link> / <span className="text-primary">{p.name}</span></nav>
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <ProductImage src={img?.url ?? null} alt={img?.alt ?? p.name} priority sizes="(max-width:768px) 100vw, 50vw" className="card" />
          {p.images.length > 1 && <ul className="mt-3 flex gap-2 overflow-x-auto">{p.images.map((im, i) => <li key={im.id}><Link href={`?img=${i}`} scroll={false} className="block w-16 overflow-hidden rounded-lg border border-line"><ProductImage src={im.url} alt={im.alt ?? `${p.name} ${i + 1}`} sizes="64px" /></Link></li>)}</ul>}
        </div>
        <div className="space-y-4">
          <div><p className="text-sm text-ink/60">{p.brand?.name} · SKU {p.sku}</p><h1 className="mt-1 text-2xl sm:text-3xl">{p.name}</h1></div>
          <Stars value={c.rating} count={p.ratingCount} />
          <p className="flex flex-wrap items-baseline gap-3"><span className="text-3xl font-bold text-primary">{money(c.price)}</span>
            {c.discount > 0 && <><s className="text-ink/50">{money(c.regular)}</s><span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">{c.discount}% OFF</span></>}</p>
          <p className={`flex items-center gap-1.5 text-sm font-medium ${c.inStock ? "text-accent" : "text-red-600"}`}><span className="h-2 w-2 rounded-full bg-current" />{c.inStock ? (c.stock <= 10 ? `Only ${c.stock} left` : "In Stock") : "Out of stock"}</p>
          {p.shortDescription && <p className="text-sm text-ink/80">{p.shortDescription}</p>}
          {p.prescriptionRequired && <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><FileText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />Prescription required. This item can only be ordered with an approved prescription on your account.</p>}
          <QtyAdd productId={p.id} stock={c.stock} rx={p.prescriptionRequired} />
          <WishlistButton productId={p.id} initial={wished.has(p.id)} withLabel className="!justify-start px-2" />
        </div>
      </div>

      <section className="mt-10">
        <div role="tablist" className="flex gap-6 border-b border-line">{tabs.map(([k, l]) => (
          <Link key={k} role="tab" aria-selected={tab === k} href={`?tab=${k}`} scroll={false} className={`-mb-px flex min-h-[44px] items-center border-b-2 text-sm font-semibold ${tab === k ? "border-secondary text-secondary" : "border-transparent text-ink/60"}`}>{l}</Link>))}</div>
        <div className="py-6">
          {tab === "desc" && <div className="space-y-4 text-sm leading-relaxed text-ink/80">
            <p className="whitespace-pre-line">{p.description || p.shortDescription || "No description provided."}</p>
            {p.ingredients && <div><h3 className="text-base">Ingredients</h3><p className="whitespace-pre-line">{p.ingredients}</p></div>}
            {p.usageInfo && <div><h3 className="text-base">Usage information (from the manufacturer)</h3><p className="whitespace-pre-line">{p.usageInfo}</p></div>}
            <p className="flex items-center gap-1.5 text-xs text-ink/60"><Check className="h-3.5 w-3.5" aria-hidden />Always read the label and follow your healthcare professional&apos;s advice.</p></div>}
          {tab === "specs" && (p.specifications.length ? <dl className="grid max-w-2xl divide-y divide-line rounded-xl border border-line text-sm">{p.specifications.map((s) => <div key={s.id} className="grid grid-cols-3 gap-2 p-3"><dt className="font-semibold text-primary">{s.name}</dt><dd className="col-span-2">{s.value}</dd></div>)}</dl> : <p className="text-sm">No specifications listed.</p>)}
          {tab === "reviews" && <div className="max-w-2xl space-y-4">{p.reviews.length ? p.reviews.map((r) => (
            <article key={r.id} className="card p-4"><div className="flex items-center justify-between"><Stars value={r.rating} /><span className="text-xs text-ink/50">{r.createdAt.toLocaleDateString("en-GB")}</span></div>
              {r.title && <h3 className="mt-1 text-sm">{r.title}</h3>}<p className="mt-1 text-sm text-ink/80">{r.body}</p><div className="mt-2 flex items-center justify-between"><p className="text-xs font-semibold text-primary">{r.user.name}</p><form action={reportReview.bind(null, r.id)}><button className="min-h-[44px] text-xs text-ink/50 hover:text-red-600">Report</button></form></div>
              {r.reply && <p className="mt-3 rounded-lg bg-surface p-3 text-sm"><strong>KryoHealth:</strong> {r.reply}</p>}</article>)) : <p className="text-sm">No reviews yet.</p>}
            {user ? <ReviewForm productId={p.id} /> : <p className="text-sm"><Link href={`/login?next=/product/${p.slug}`} className="font-semibold text-secondary">Log in</Link> to write a review.</p>}</div>}
        </div>
      </section>
      {related.length > 0 && <section className="mt-6"><h2 className="mb-4 text-xl">Related Products</h2><ProductGrid items={related} wished={wished} /></section>}
      {recent.length > 0 && <section className="mt-10"><h2 className="mb-4 text-xl">Recently Viewed</h2><ProductGrid items={recent} wished={wished} /></section>}
    </main>
  );
}
