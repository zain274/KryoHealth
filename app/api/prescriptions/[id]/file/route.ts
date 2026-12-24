import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";

/** The only way to read a prescription document: the owner, or staff with prescriptions.verify. */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const u = await getCurrentUser(); if (!u) return new NextResponse("Unauthorized", { status: 401 });
  const rx = await prisma.prescription.findUnique({ where: { id: params.id }, include: { file: true } });
  const staff = hasPermission(u, "prescriptions.verify");
  if (!rx?.file || (rx.userId !== u.id && !staff)) return new NextResponse("Not found", { status: 404 }); // same answer for "missing" and "not yours"
  if (rx.userId !== u.id) await audit({ userId: u.id, action: "prescription.view", entity: "Prescription", entityId: rx.id });
  return new NextResponse(new Uint8Array(rx.file.data), { headers: { "Content-Type": rx.fileType, "Content-Disposition": `inline; filename="${rx.fileKey}"`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store", "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; sandbox" } });
}
