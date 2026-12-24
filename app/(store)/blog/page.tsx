import Link from "next/link";
import { prisma } from "@/lib/prisma";
export const metadata = { title: "Blog" };
export const dynamic = "force-dynamic";
export default async function Blog() {
  const posts = await prisma.blog.findMany({ where: { status: "PUBLISHED", deletedAt: null }, orderBy: { publishedAt: "desc" }, take: 30, include: { category: true } });
  return (
    <main className="container py-8"><h1 className="mb-5 text-3xl">Blog</h1>
      {!posts.length ? <p className="card p-8 text-center text-sm">No articles published yet.</p> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p) => (
        <Link key={p.id} href={`/blog/${p.slug}`} className="card p-5 transition hover:shadow-lift">{p.category && <span className="text-xs font-semibold text-secondary">{p.category.name}</span>}<h2 className="mt-1 text-lg">{p.title}</h2><p className="mt-2 line-clamp-3 text-sm text-ink/70">{p.excerpt}</p></Link>))}</div>}</main>
  );
}
