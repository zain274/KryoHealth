import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { clean } from "@/lib/sanitize";
export const dynamic = "force-dynamic";
const get = (slug: string) => prisma.page.findFirst({ where: { slug, status: "PUBLISHED", deletedAt: null } });
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await get(params.slug); return p ? { title: p.seoTitle ?? p.title, description: p.metaDescription ?? undefined } : {};
}
export default async function CmsPage({ params }: { params: { slug: string } }) {
  const p = await get(params.slug); if (!p) notFound();
  return <main className="container max-w-3xl py-8"><h1 className="mb-4 text-3xl">{p.title}</h1><div className="space-y-3 text-sm leading-relaxed text-ink/85 [&_a]:text-secondary [&_a]:underline [&_h2]:mt-5 [&_h2]:text-xl [&_h3]:mt-4 [&_h3]:text-lg [&_li]:ml-5 [&_li]:list-disc" dangerouslySetInnerHTML={{ __html: clean(p.content) }} /></main>;
}
