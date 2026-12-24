import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { guardApi } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { saveImage, UploadError } from "@/lib/storage";
import { audit } from "@/lib/audit";
export const runtime = "nodejs";

/** One file per request. Filename = SKU (CET-250.jpg = main image, CET-250__2.jpg = gallery image 2). */
export async function POST(req: Request) {
  const g = await guardApi("products.update"); if ("error" in g) return g.error;
  if (!rateLimit(`bulkimg:${g.user.id}`, 400, 3600_000).ok) return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  const form = await req.formData().catch(() => null); const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  const base = file.name.replace(/\.[^.]+$/, ""); const [rawSku, rawIdx] = base.split("__"); const sku = rawSku.trim();
  const idx = rawIdx ? Number(rawIdx) : 0; if (!sku || !Number.isInteger(idx) || idx < 0 || idx > 11) return NextResponse.json({ error: "Name the file SKU.jpg or SKU__2.jpg (2 to 11)." }, { status: 400 });
  const product = (await prisma.product.findFirst({ where: { sku, deletedAt: null } })) ?? (await prisma.product.findFirst({ where: { sku: sku.toUpperCase(), deletedAt: null } })) ?? (await prisma.product.findFirst({ where: { sku: sku.toLowerCase(), deletedAt: null } }));
  if (!product) return NextResponse.json({ error: `No product with SKU ${sku}.` }, { status: 404 });
  try {
    const url = await saveImage(file); const replace = form?.get("replace") === "1";
    if (idx === 0) {
      if (replace) await prisma.productImage.deleteMany({ where: { productId: product.id } });
      else { await prisma.productImage.updateMany({ where: { productId: product.id }, data: { isPrimary: false, sortOrder: { increment: 1 } } }); }
      await prisma.productImage.create({ data: { productId: product.id, url, alt: product.name, isPrimary: true, sortOrder: 0 } });
    } else await prisma.productImage.create({ data: { productId: product.id, url, alt: product.name, isPrimary: false, sortOrder: idx } });
    await audit({ userId: g.user.id, action: "product.image.bulk", entity: "Product", entityId: product.id, meta: { sku, idx } }); revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, name: product.name, url });
  } catch (e) { if (e instanceof UploadError) return NextResponse.json({ error: e.message }, { status: 400 }); console.error(e); return NextResponse.json({ error: "Upload failed." }, { status: 500 }); }
}
