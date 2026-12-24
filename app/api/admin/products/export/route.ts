import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardApi } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
export async function GET() {
  const g = await guardApi("products.read"); if ("error" in g) return g.error;
  const rows = await prisma.product.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, include: { category: true, brand: true, inventory: true } });
  const csv = toCsv([["name", "sku", "category", "brand", "regularPrice", "salePrice", "stock", "status", "prescriptionRequired"],
    ...rows.map((p) => [p.name, p.sku, p.category.slug, p.brand?.slug ?? "", Number(p.regularPrice), p.salePrice != null ? Number(p.salePrice) : "", p.inventory?.quantity ?? 0, p.status, p.prescriptionRequired ? "true" : "false"])]);
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="products.csv"', "Cache-Control": "no-store" } });
}
