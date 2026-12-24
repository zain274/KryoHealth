import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
export async function audit(a: { userId?: string | null; action: string; entity: string; entityId?: string; meta?: Record<string, unknown> }) {
  try {
    const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    await prisma.auditLog.create({ data: { userId: a.userId ?? null, action: a.action, entity: a.entity, entityId: a.entityId, meta: a.meta as object | undefined, ip } });
  } catch (e) { console.error("audit failed", e); } // never block the user action
}
