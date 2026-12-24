import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardApi } from "@/lib/auth";
import { buildInvoicePdf } from "@/lib/invoice-pdf";
import { getSettings } from "@/lib/services/settings";
export const runtime = "nodejs";
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const g = await guardApi("orders.read"); if ("error" in g) return g.error;
  const o = await prisma.order.findUnique({ where: { id: params.id }, include: { items: true, payments: true } }); if (!o) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const s = await getSettings();
  const pdf = await buildInvoicePdf({ orderNumber: o.orderNumber, createdAt: o.createdAt, store: s["site.name"], contact: `${s["contact.email"]} | ${s["contact.phone"]}`,
    billTo: [`${o.firstName} ${o.lastName}`, o.addressLine, `${o.city}, ${o.province} ${o.postalCode ?? ""}`.trim(), o.phone, o.email], payment: `${o.payments[0]?.method.replace("_", " ") ?? "-"} (${o.payments[0]?.status.toLowerCase() ?? "-"})`,
    items: o.items.map((i) => ({ name: i.name, qty: i.quantity, price: Number(i.unitPrice), total: Number(i.lineTotal) })), subtotal: Number(o.subtotal), discount: Number(o.discountTotal), shipping: Number(o.shippingTotal), tax: Number(o.taxTotal), total: Number(o.grandTotal) });
  return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="invoice-${o.orderNumber}.pdf"`, "Cache-Control": "no-store" } });
}
