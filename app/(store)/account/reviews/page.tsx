import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { Stars } from "@/components/storefront/stars";
export const metadata = { title: "My reviews" };
export const dynamic = "force-dynamic";
export default async function Reviews() {
  const u = await requireUser("/account/reviews");
  const list = await prisma.review.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, include: { product: { select: { name: true, slug: true } } } });
  return (
    <div className="space-y-4"><h1 className="text-2xl">My Reviews</h1>{!list.length && <p className="card p-6 text-sm">You haven&apos;t reviewed anything yet. Reviews can be written on products you&apos;ve purchased.</p>}
      {list.map((r) => <article key={r.id} className="card p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/product/${r.product.slug}`} className="font-semibold text-primary">{r.product.name}</Link><span className="rounded-full bg-surface px-2 py-0.5 text-xs">{r.status}</span></div><Stars value={r.rating} /><p className="mt-1">{r.body}</p></article>)}</div>
  );
}
