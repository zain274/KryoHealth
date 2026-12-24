import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { clean } from "@/lib/sanitize";
export const dynamic = "force-dynamic";
const get = (slug: string) => prisma.blog.findFirst({ where: { slug, status: "PUBLISHED", deletedAt: null }, include: { category: true, tags: true } });
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await get(params.slug); return p ? { title: p.seoTitle ?? p.title, description: p.metaDescription ?? p.excerpt ?? undefined } : {};
}
export default async function Post({ params }: { params: { slug: string } }) {
  const p = await get(params.slug); if (!p) notFound();
  return <main className="container max-w-3xl py-8"><p className="text-xs text-ink/60">{p.publishedAt?.toLocaleDateString("en-GB")}{p.category && ` · ${p.category.name}`}</p><h1 className="my-2 text-3xl">{p.title}</h1>
    <div className="space-y-3 text-sm leading-relaxed text-ink/85 [&_a]:text-secondary [&_a]:underline [&_h2]:mt-5 [&_h2]:text-xl [&_li]:ml-5 [&_li]:list-disc" dangerouslySetInnerHTML={{ __html: clean(p.content) }} />
    <p className="mt-6 text-xs text-ink/60">General information only, not medical advice.</p></main>;
}
