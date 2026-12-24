import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardApi } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { audit } from "@/lib/audit";
export async function GET() {
  const g = await guardApi("customers.read"); if ("error" in g) return g.error;
  const rows = await prisma.user.findMany({ where: { roleId: null, deletedAt: null }, orderBy: { createdAt: "desc" }, include: { _count: { select: { orders: true } } } });
  await audit({ userId: g.user.id, action: "customer.export", entity: "User", meta: { count: rows.length } });
  const csv = toCsv([["name", "email", "phone", "status", "orders", "joined"], ...rows.map((c) => [c.name, c.email, c.phone, c.status, c._count.orders, c.createdAt.toISOString().slice(0, 10)])]);
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="customers.csv"', "Cache-Control": "no-store" } });
}
