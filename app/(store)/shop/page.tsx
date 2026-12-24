import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { getCategories, getFacets, listProducts } from "@/lib/services/catalog";
import { getWishedIds } from "@/lib/services/wishlist";
import { ProductGrid } from "@/components/storefront/product-card";
export const metadata = { title: "Shop" };
export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const arr = (v: SP[string]) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const one = (v: SP[string]) => (Array.isArray(v) ? v[0] : v);
const num = (v: SP[string]) => { const n = Number(one(v)); return one(v) && Number.isFinite(n) ? n : undefined; };

export default async function Shop({ searchParams: sp }: { searchParams: SP }) {
  const params = { q: one(sp.q)?.slice(0, 100), category: arr(sp.category), brand: arr(sp.brand), min: num(sp.min), max: num(sp.max), rating: num(sp.rating),
    inStock: one(sp.inStock) === "1", onSale: one(sp.onSale) === "1", sort: one(sp.sort), page: num(sp.page), per: num(sp.per) };
  const [res, cats, brands, wished] = await Promise.all([listProducts(params), getCategories(), getFacets(), getWishedIds()]);
  const href = (page: number) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries(sp)) for (const x of arr(v)) if (k !== "page") u.append(k, x); u.set("page", String(page)); return `/shop?${u}`; };
  const chk = "h-5 w-5 accent-[#078F91]";
  const filters = (
    <form action="/shop" className="space-y-5 text-sm">
      {params.q && <input type="hidden" name="q" value={params.q} />}
      <fieldset><legend className="mb-2 font-bold text-primary">Categories</legend>{cats.map((c) => (
        <label key={c.id} className="flex min-h-[36px] items-center gap-2"><input type="checkbox" name="category" value={c.slug} defaultChecked={params.category.includes(c.slug)} className={chk} />{c.name} <span className="text-ink/50">({c.count})</span></label>))}</fieldset>
      {brands.length > 0 && <fieldset><legend className="mb-2 font-bold text-primary">Brands</legend>{brands.map((b) => (
        <label key={b.slug} className="flex min-h-[36px] items-center gap-2"><input type="checkbox" name="brand" value={b.slug} defaultChecked={params.brand.includes(b.slug)} className={chk} />{b.name} <span className="text-ink/50">({b.count})</span></label>))}</fieldset>}
      <fieldset><legend className="mb-2 font-bold text-primary">Price (Rs.)</legend><div className="flex gap-2">
        <input name="min" type="number" min={0} placeholder="Min" defaultValue={params.min} aria-label="Minimum price" className="min-h-[44px] w-full rounded-lg border border-line px-2" />
        <input name="max" type="number" min={0} placeholder="Max" defaultValue={params.max} aria-label="Maximum price" className="min-h-[44px] w-full rounded-lg border border-line px-2" /></div></fieldset>
      <fieldset><legend className="mb-2 font-bold text-primary">Rating</legend>{[4, 3].map((r) => (
        <label key={r} className="flex min-h-[36px] items-center gap-2"><input type="radio" name="rating" value={r} defaultChecked={params.rating === r} className={chk} />{r} stars &amp; up</label>))}
        <label className="flex min-h-[36px] items-center gap-2"><input type="radio" name="rating" value="" defaultChecked={!params.rating} className={chk} />Any</label></fieldset>
      <fieldset><legend className="mb-2 font-bold text-primary">Availability &amp; offers</legend>
        <label className="flex min-h-[36px] items-center gap-2"><input type="checkbox" name="inStock" value="1" defaultChecked={params.inStock} className={chk} />In stock only</label>
        <label className="flex min-h-[36px] items-center gap-2"><input type="checkbox" name="onSale" value="1" defaultChecked={params.onSale} className={chk} />On sale</label></fieldset>
      <div className="flex gap-2"><button className="btn-primary flex-1">Apply</button><Link href="/shop" className="btn-outline">Reset</Link></div>
    </form>
  );
  return (
    <main className="container py-6">
      <h1 className="text-2xl">{params.q ? `Results for “${params.q}”` : "Shop"}</h1>
      <p className="mb-5 text-sm text-ink/70">Browse our wide range of healthcare products</p>
      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block"><div className="card p-4">{filters}</div></aside>
        <details className="card lg:hidden"><summary className="flex min-h-[44px] cursor-pointer items-center gap-2 px-4 font-semibold text-primary"><SlidersHorizontal className="h-4 w-4" aria-hidden />Filters</summary><div className="border-t border-line p-4">{filters}</div></details>
        <div>
          <form action="/shop" className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            {Object.entries(sp).filter(([k]) => !["sort", "per", "page"].includes(k)).flatMap(([k, v]) => arr(v).map((x) => <input key={k + x} type="hidden" name={k} value={x} />))}
            <p>Showing {res.total ? (res.page - 1) * res.per + 1 : 0}–{Math.min(res.page * res.per, res.total)} of {res.total} results</p>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="sr-only">Sort</label>
              <select id="sort" name="sort" defaultValue={params.sort ?? "latest"} className="min-h-[44px] rounded-lg border border-line px-2">
                <option value="latest">Latest</option><option value="price_asc">Price: Low to High</option><option value="price_desc">Price: High to Low</option><option value="best">Best Selling</option><option value="rating">Top Rated</option></select>
              <label htmlFor="per" className="sr-only">Per page</label>
              <select id="per" name="per" defaultValue={String(res.per)} className="min-h-[44px] rounded-lg border border-line px-2"><option>12</option><option>24</option><option>48</option></select>
              <button className="btn-outline !min-h-[44px] !px-3">Go</button></div>
          </form>
          {res.items.length ? <ProductGrid items={res.items} wished={wished} /> : <div className="card p-10 text-center text-sm text-ink/70">No products match your filters. <Link href="/shop" className="font-semibold text-secondary">Clear filters</Link></div>}
          {res.pages > 1 && <nav aria-label="Pagination" className="mt-8 flex flex-wrap justify-center gap-2">{Array.from({ length: res.pages }, (_, i) => i + 1).slice(Math.max(0, res.page - 4), res.page + 3).map((n) => (
            <Link key={n} href={href(n)} aria-current={n === res.page ? "page" : undefined} className={`grid h-11 min-w-11 place-items-center rounded-lg border px-3 text-sm ${n === res.page ? "border-secondary bg-secondary text-white" : "border-line"}`}>{n}</Link>))}</nav>}
        </div>
      </div>
    </main>
  );
}
