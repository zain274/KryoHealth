import { NextResponse } from "next/server";
import { getProductBySlug, toCard } from "@/lib/services/catalog";
export async function GET(_: Request, { params }: { params: { slug: string } }) {
  const p = await getProductBySlug(params.slug);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const c = toCard({ ...p, images: p.images.slice(0, 1) });
  return NextResponse.json({ id: c.id, slug: c.slug, name: c.name, brand: c.brand, price: c.price, regular: c.regular, image: c.image, stock: c.stock, summary: p.shortDescription, rx: c.rx });
}
