import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Headset, Lock, RotateCcw, Search, ShieldCheck, Store, Truck, Pill, FlaskConical, Droplets, Baby, Activity, HeartPulse, Stethoscope, Star, Award } from "lucide-react";
import { getHomeData } from "@/lib/services/catalog";
import { getSettings } from "@/lib/services/settings";
import { getWishedIds } from "@/lib/services/wishlist";
import { ProductGrid } from "@/components/storefront/product-card";
import { Section } from "@/components/storefront/section";
import { NewsletterForm } from "@/components/storefront/newsletter-form";
import { money } from "@/lib/utils";
export const dynamic = "force-dynamic";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  pill: Pill,
  "flask-conical": FlaskConical,
  droplets: Droplets,
  baby: Baby,
  activity: Activity,
  "heart-pulse": HeartPulse,
  stethoscope: Stethoscope,
};

const badges = [
  [ShieldCheck, "100% Original", "Products"],
  [Truck, "Fast Delivery", "All Over Pakistan"],
  [Lock, "Secure", "Payments"],
] as const;

const trust = [
  [BadgeCheck, "Genuine Products"],
  [Lock, "Secure Checkout"],
  [Truck, "Fast Delivery"],
  [Store, "Trusted Sellers"],
  [RotateCcw, "Easy Returns"],
  [Headset, "24/7 Support"],
] as const;

export default async function Home() {
  const [d, s, wished] = await Promise.all([getHomeData(), getSettings(), getWishedIds()]);
  const b = d.banner, threshold = Number(s["shipping.freeThreshold"]);
  const maxOff = d.offers.reduce((m, o) => Math.max(m, o.discount), 0);

  return (
    <>
      {/* Hero Section matching KryoHealth mockup */}
      <section className="relative overflow-hidden border-b border-line/60 bg-gradient-to-r from-[#EEF7F9] via-[#F4FAFB] to-[#DFF0F4]">
        <div className="container grid items-center gap-8 py-8 md:grid-cols-[1.05fr_1fr] md:py-12">
          <div className="relative z-10 min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary/70">
              YOUR TRUSTED ONLINE PHARMACY
            </p>
            <h1 className="mt-2.5 text-4xl font-extrabold leading-[1.08] text-primary sm:text-5xl lg:text-[3.4rem]">
              {b ? b.heading : (
                <>
                  Health &amp; Wellness
                  <br />
                  <span className="text-accent">Made Easy</span>
                </>
              )}
            </h1>
            <p className="mt-3.5 max-w-md text-sm leading-relaxed text-ink/75 sm:text-base">
              {b?.description ?? "Get genuine medicines, healthcare essentials and wellness products — delivered to your doorstep."}
            </p>
            <form action="/shop" role="search" className="mt-5 flex w-full max-w-lg items-center overflow-hidden rounded-full border border-line bg-white p-1 shadow-card focus-within:border-secondary">
              <label htmlFor="hero-q" className="sr-only">Search products</label>
              <Search className="ml-3.5 h-4 w-4 shrink-0 text-ink/45" aria-hidden />
              <input
                id="hero-q"
                name="q"
                placeholder="Search for medicines, health products…"
                className="min-h-[42px] w-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
              />
              <button className="min-h-[42px] shrink-0 rounded-full bg-secondary px-6 text-sm font-semibold text-white transition hover:bg-[#067A7C]">
                Search
              </button>
            </form>
            {b?.buttonLink && (
              <Link href={b.buttonLink} className="btn-primary mt-4 rounded-full">
                {b.buttonText ?? "Shop Now"}
              </Link>
            )}
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
              {badges.map(([I, a, c]) => (
                <li key={a} className="flex items-center gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-primary shadow-sm ring-1 ring-line">
                    <I className="h-4 w-4 text-secondary" aria-hidden />
                  </span>
                  <span className="text-xs leading-tight text-ink/75">
                    <strong className="block font-bold text-primary">{a}</strong>
                    {c}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl bg-white/60 shadow-card ring-1 ring-white/80">
              <img
                src={b?.imageUrl || "/hero/hero.webp"}
                alt={b?.heading || "KryoHealth products"}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      <Section title="Shop by Category" sub="Find the right products for your health and lifestyle." href="/shop" linkLabel="View All Categories">
        <ul className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {d.categories.slice(0, 6).map((c) => {
            const I = ICONS[c.icon ?? ""] ?? Pill;
            return (
              <li key={c.id}>
                <Link
                  href={`/shop?category=${c.slug}`}
                  className="card group flex h-full min-h-[44px] flex-col items-center gap-2.5 p-5 text-center hover:-translate-y-1 hover:border-secondary/30 hover:shadow-lift"
                >
                  <span className="grid h-14 w-14 place-items-center overflow-hidden rounded-full bg-[#E6F6F5] text-secondary transition group-hover:bg-secondary group-hover:text-white">
                    {c.imageUrl ? (
                      <Image src={c.imageUrl} alt="" width={56} height={56} className="h-full w-full object-cover" />
                    ) : (
                      <I className="h-6 w-6" />
                    )}
                  </span>
                  <span className="text-sm font-bold text-primary">{c.name}</span>
                  <span className="mt-auto flex items-center gap-1 text-xs font-semibold text-secondary">
                    Shop Now <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>

      {/* Featured Products */}
      {d.featured.length > 0 && (
        <Section title="Featured Products" sub="Top quality products at the best prices." href="/shop?sort=latest" linkLabel="View All Products">
          <ProductGrid items={d.featured.slice(0, 5)} wished={wished} wide />
        </Section>
      )}

      {/* Special Offer Split Banner */}
      <section className="container py-6">
        <div className="grid overflow-hidden rounded-3xl border border-line bg-gradient-to-r from-[#E6F4F8] via-[#F2FAFB] to-white shadow-card md:grid-cols-[1fr_290px]">
          <div className="flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-9">
            <div>
              {maxOff >= 5 ? (
                <>
                  <p className="text-lg font-bold text-primary">Special Offer</p>
                  <p className="mt-1 text-4xl font-extrabold text-secondary sm:text-5xl">Up to {maxOff}% OFF</p>
                  <p className="mt-2 text-sm text-ink/75">On Selected Health &amp; Wellness Products</p>
                </>
              ) : (
                <>
                  <p className="text-lg font-bold text-primary">Special Offer</p>
                  <p className="mt-1 text-3xl font-extrabold text-secondary sm:text-4xl">Up to 25% OFF</p>
                  <p className="mt-2 text-sm text-ink/75">Free shipping on orders above {money(threshold)}</p>
                </>
              )}
              <Link href={maxOff >= 5 ? "/shop?onSale=1" : "/shop"} className="btn-primary mt-5 rounded-full px-6">
                Shop Now <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            {d.offers.length > 0 && (
              <ul className="flex -space-x-4" aria-hidden>
                {d.offers.slice(0, 4).map((o) => (
                  <li key={o.id} className="relative h-24 w-24 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-card sm:h-28 sm:w-28">
                    {o.image && <Image src={o.image} alt="" fill sizes="112px" className="object-contain p-1.5" />}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <ul className="flex flex-col justify-center gap-4 bg-gradient-to-br from-secondary to-[#066B78] p-7 text-white">
            {[
              [ShieldCheck, "Original Products"],
              [Award, "Trusted Brands"],
              [Truck, "Fast Delivery"],
            ].map(([I, t]) => {
              const Icon = I as typeof Award;
              return (
                <li key={t as string} className="flex items-center gap-3 text-sm font-semibold">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  {t as string}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {d.bestSellers.length > 0 && <Section title="Best Selling Products" href="/shop?sort=best" tint><ProductGrid items={d.bestSellers.slice(0, 5)} wished={wished} wide /></Section>}
      {d.newArrivals.length > 0 && <Section title="New Arrivals" href="/shop?sort=latest"><ProductGrid items={d.newArrivals.slice(0, 5)} wished={wished} wide /></Section>}
      {d.offers.length > 0 && <Section title="Special Offers" href="/shop?onSale=1" tint><ProductGrid items={d.offers.slice(0, 5)} wished={wished} wide /></Section>}

      {/* Trust Bar */}
      <div className="border-y border-line bg-white">
        <ul className="container grid grid-cols-2 gap-4 py-6 sm:grid-cols-3 lg:grid-cols-6">
          {trust.map(([I, t]) => (
            <li key={t} className="flex items-center gap-2.5 text-sm font-semibold text-primary">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E8F6F6] text-secondary">
                <I className="h-5 w-5" />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </div>

      {/* Customer Reviews */}
      {d.reviews.length > 0 && (
        <Section title="Customer Reviews" tint>
          <div className="grid gap-4 md:grid-cols-3">
            {d.reviews.map((r) => (
              <figure key={r.id} className="card p-5">
                <div className="flex gap-0.5">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden />
                  ))}
                </div>
                <blockquote className="mt-3 text-sm leading-relaxed text-ink/80">{r.body}</blockquote>
                <figcaption className="mt-3 text-sm font-bold text-primary">{r.user.name}</figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}

      {/* Newsletter */}
      <section className="container py-10">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-line bg-gradient-to-br from-surface to-white p-8 text-center shadow-card">
          <h2 className="text-xl sm:text-2xl">Stay in the loop</h2>
          <p className="text-sm text-ink/70">Offers and health-shop news, no spam.</p>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
