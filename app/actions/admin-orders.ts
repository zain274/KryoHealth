"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { OrderStatus } from "@prisma/client";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { safeNext } from "@/lib/auth/redirect";
import { changeOrderStatus, OrderAdminError, refundPayment, setPaymentStatus } from "@/lib/services/order-admin";
import { msg } from "@/lib/admin-utils";

const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
function back(f: FormData, text: string, kind: "ok" | "err" = "ok"): never {
  const to = safeNext(f.get("back")); const base = to?.startsWith("/admin") ? to.split("?")[0] : "/admin/orders";
  redirect(`${base}?${msg(text, kind)}`);
}
async function run(f: FormData, fn: () => Promise<string>): Promise<never> {
  try { back(f, await fn()); } catch (e) { if (e instanceof OrderAdminError) back(f, e.message, "err"); throw e; }
}
export async function updateOrderStatusAction(f: FormData) {
  const u = await requirePermission("orders.update"); const id = String(f.get("orderId")), to = String(f.get("status"));
  if (!STATUSES.includes(to)) back(f, "Choose a valid status", "err");
  await run(f, async () => { await changeOrderStatus(id, to as OrderStatus, u, String(f.get("note") ?? "").slice(0, 300)); await audit({ userId: u.id, action: `order.status.${to.toLowerCase()}`, entity: "Order", entityId: id }); revalidatePath("/admin/orders"); return `Order is now ${to.replace(/_/g, " ").toLowerCase()}`; });
}
export async function refundAction(f: FormData) {
  const u = await requirePermission("orders.refund"); const pid = String(f.get("paymentId")); const raw = String(f.get("amount") ?? "").trim();
  await run(f, async () => { const r = await refundPayment(pid, { amount: raw ? Number(raw) : undefined, restock: f.get("restock") === "on", note: String(f.get("note") ?? "").slice(0, 300) }, u);
    await audit({ userId: u.id, action: "payment.refund", entity: "Payment", entityId: pid, meta: { amount: r.amt, full: r.full } }); revalidatePath("/admin", "layout"); return `Refunded Rs. ${r.amt.toLocaleString()}${r.full ? " (full)" : " (partial)"}`; });
}
export async function paymentStatusAction(f: FormData) {
  const u = await requirePermission("payments.manage"); const to = String(f.get("status")); const pid = String(f.get("paymentId"));
  if (!["PAID", "FAILED", "PENDING"].includes(to)) back(f, "Invalid status", "err");
  await run(f, async () => { await setPaymentStatus(pid, to as "PAID", u, String(f.get("transactionId") ?? "").trim().slice(0, 100)); await audit({ userId: u.id, action: `payment.${to.toLowerCase()}`, entity: "Payment", entityId: pid }); revalidatePath("/admin", "layout"); return "Payment updated"; });
}
