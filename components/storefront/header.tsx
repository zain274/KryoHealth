import Image from "next/image";
import Link from "next/link";
import { Heart, Menu, Search, ShoppingCart, ShieldCheck, Truck, UserRound, BadgeCheck, LayoutGrid } from "lucide-react";
import { getCategories } from "@/lib/services/catalog";
import { cartCount } from "@/lib/services/cart";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/services/settings";
import { money } from "@/lib/utils";

export async function Header() {
  const [cats, count, user, s] = await Promise.all([getCategories(), cartCount(), getCurrentUser(), getSettings()]);
  return (
    <header className="sticky top-0 z-40 bg-white/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/90">
      {/* Top Announcement Bar */}
      <div className="hidden bg-primary text-xs text-white/95 md:block">
        <div className="container flex h-9 items-center gap-5">
          <span className="flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 text-accent" aria-hidden />
            Free Delivery above {money(Number(s["shipping.freeThreshold"]))}
          </span>
          <span className="text-white/25" aria-hidden>|</span>
          <span className="flex items-center gap-1.5">
            <BadgeCheck className="h-3.5 w-3.5 text-accent" aria-hidden />
            100% Original Products
          </span>
          <span className="text-white/25" aria-hidden>|</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden />
            Fast &amp; Safe Delivery
          </span>
          <div className="ml-auto flex items-center gap-4">
            <Link href="/track-order" className="hover:text-accent hover:underline">Track Order</Link>
            <Link href={user ? "/account" : "/login"} className="flex items-center gap-1.5 hover:text-accent">
              <UserRound className="h-3.5 w-3.5" aria-hidden />
              <span>{user ? user.name.split(" ")[0] : "Login / Register"}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="container flex h-14 items-center gap-2 sm:h-16 sm:gap-3 md:h-20 md:gap-6">
        <details className="relative md:hidden">
          <summary className="grid h-10 w-10 cursor-pointer list-none place-items-center rounded-xl hover:bg-surface" aria-label="Menu">
            <Menu className="h-6 w-6 text-primary" />
          </summary>
          <nav className="absolute left-0 top-12 z-50 max-h-[75vh] w-64 overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-lift" aria-label="Mobile">
            <Link href="/shop" className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-semibold text-primary hover:bg-surface">All Products</Link>
            {cats.map((c) => (
              <Link key={c.id} href={`/shop?category=${c.slug}`} className="flex min-h-[44px] items-center rounded-lg px-3 text-sm hover:bg-surface">
                {c.name}
              </Link>
            ))}
            <div className="my-1 border-t border-line" />
            <Link href="/track-order" className="flex min-h-[44px] items-center rounded-lg px-3 text-sm hover:bg-surface">Track Order</Link>
            <Link href="/blog" className="flex min-h-[44px] items-center rounded-lg px-3 text-sm hover:bg-surface">Blog</Link>
            <Link href="/contact-us" className="flex min-h-[44px] items-center rounded-lg px-3 text-sm hover:bg-surface">Contact</Link>
          </nav>
        </details>

        <Link href="/" aria-label="KryoHealth home" className="shrink-0">
          <Image
            src={s["site.logo"] || "/logo/kryohealth-logo-trim.png"}
            alt={s["site.name"]}
            width={230}
            height={180}
            priority
            className="h-9 w-auto sm:h-11 md:h-[60px]"
          />
        </Link>

        {/* Desktop Search */}
        <form action="/shop" role="search" className="hidden max-w-2xl flex-1 md:flex">
          <label htmlFor="q" className="sr-only">Search products</label>
          <input
            id="q"
            name="q"
            placeholder="Search for medicines, health products…"
            className="min-h-[44px] w-full rounded-l-full border border-r-0 border-line bg-surface/50 px-5 text-sm outline-none transition focus:border-secondary focus:bg-white"
          />
          <button
            className="grid w-14 place-items-center rounded-r-full bg-secondary text-white transition hover:bg-[#067A7C]"
            aria-label="Search"
          >
            <Search className="h-5 w-5" />
          </button>
        </form>

        <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5">
          <Link
            href={user ? "/account" : "/login"}
            className="flex min-h-[40px] items-center gap-2 rounded-xl px-2 text-sm font-medium text-primary hover:bg-surface sm:px-3"
            aria-label={user ? "My account" : "Log in"}
          >
            <UserRound className="h-5 w-5 text-secondary" />
            <span className="hidden lg:block">{user ? user.name.split(" ")[0] : "Login / Register"}</span>
          </Link>
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="grid h-10 w-10 place-items-center rounded-xl text-primary hover:bg-surface sm:h-11 sm:w-11"
          >
            <Heart className="h-5 w-5" />
          </Link>
          <Link
            href="/cart"
            aria-label={`Cart, ${count} items`}
            className="relative grid h-10 w-10 place-items-center rounded-xl text-primary hover:bg-surface sm:h-11 sm:w-11"
          >
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white shadow-sm">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="border-t border-line/60 px-4 py-2 md:hidden">
        <form action="/shop" role="search" className="flex w-full">
          <label htmlFor="mobile-q" className="sr-only">Search products</label>
          <input
            id="mobile-q"
            name="q"
            placeholder="Search medicines, health products…"
            className="min-h-[40px] w-full min-w-0 rounded-l-full border border-r-0 border-line bg-surface/60 px-4 text-sm outline-none focus:border-secondary focus:bg-white"
          />
          <button
            className="grid w-12 shrink-0 place-items-center rounded-r-full bg-secondary text-white"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Desktop Category Navigation Bar */}
      <nav className="hidden border-t border-line/80 bg-white md:block" aria-label="Primary">
        <div className="container flex h-11 items-center gap-6 overflow-x-auto text-sm font-medium text-ink/80">
          <Link href="/shop" className="flex shrink-0 items-center gap-2 font-semibold text-primary hover:text-secondary">
            <LayoutGrid className="h-4 w-4 text-secondary" aria-hidden />
            All Categories
          </Link>
          <span className="h-4 w-px shrink-0 bg-line" aria-hidden />
          <Link href="/" className="shrink-0 font-semibold text-secondary hover:text-secondary">Home</Link>
          {cats.slice(0, 6).map((c) => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className="whitespace-nowrap transition hover:text-secondary">
              {c.name}
            </Link>
          ))}
          <Link href="/blog" className="shrink-0 transition hover:text-secondary">Blog</Link>
          <Link href="/contact-us" className="shrink-0 transition hover:text-secondary">Contact</Link>
        </div>
      </nav>
    </header>
  );
}
