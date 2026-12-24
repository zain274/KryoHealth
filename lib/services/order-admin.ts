import type { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mail";

export class OrderAdminError extends Error {}
export const NEXT: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["PROCESSING", "CANCELLED"], PROCESSING: ["PACKED", "CANCELLED"], PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"], OUT_FOR_DELIVERY: ["DELIVERED"], DELIVERED: ["REFUNDED"], CANCELLED: [], REFUNDED: [],
};
/** Statuses an admin may pick from the dropdown (refunds go through refundOrder). */
export const pickable = (from: OrderStatus) => NEXT[from].filter((s) => s !== "REFUNDED");
export const label = (s: string) => s.replace(/_/g, " ").toLowerCase().replace(/^\w|\s\w/g, (c) => c.toUpperCase());
type Actor = { id: string; name: string };
type Tx = Prisma.TransactionClient;
const hist = (v: unknown) => (Array.isArray(v) ? (v as object[]) : []);

/** Idempotent: a given order's stock is restored at most once (checked via its StockMovement reference). */
async function restoreStock(tx: Tx, o: { orderNumber: string; items: { productId: string; quantity: number }[] }, type: "CANCEL_RESTORE" | "RETURN", actorId: string) {
  if (await tx.stockMovement.findFirst({ where: { reference: o.orderNumber, type: { in: ["CANCEL_RESTORE", "RETURN"] } } })) return false;
  for (const it of o.items) {
    await tx.inventory.upsert({ where: { productId: it.productId }, update: { quantity: { increment: it.quantity } }, create: { productId: it.productId, quantity: it.quantity } });
    const inv = await tx.inventory.findUniqueOrThrow({ where: { productId: it.productId } });
    await tx.stockMovement.create({ data: { productId: it.productId, type, quantity: it.quantity, balanceAfter: inv.quantity, reference: o.orderNumber, createdById: actorId, note: type === "RETURN" ? "Returned after refund" : "Order cancelled" } });
    await tx.product.updateMany({ where: { id: it.productId, soldCount: { gte: it.quantity } }, data: { soldCount: { decrement: it.quantity } } });
  }
  return true;
}
async function notify(o: { userId: string | null; orderNumber: string; email: string; firstName: string }, title: string) {
  if (o.userId) await prisma.notification.create({ data: { userId: o.userId, title, body: `Order ${o.orderNumber}`, link: "/account/orders" } }).catch(() => null);
  await sendMail({ kind: "notification", to: o.email, subject: `${title} (${o.orderNumber})`, text: `Hi ${o.firstName}, ${title.toLowerCase()}. Track it any time at /track-order.` });
}

export async function changeOrderStatus(orderId: string, to: OrderStatus, actor: Actor, note?: string) {
  if (to === "REFUNDED") throw new OrderAdminError("Use the refund action to refund an order.");
  const o = await prisma.$transaction(async (tx) => {
    const o = await tx.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true, couponUsages: true } });
    if (!o) throw new OrderAdminError("Order not found.");
    if (!NEXT[o.status].includes(to)) throw new OrderAdminError(`An order that is ${label(o.status)} can't be moved to ${label(to)}.`);
    const now = new Date();
    const r = await tx.order.updateMany({ where: { id: orderId, status: o.status }, data: { status: to, cancelledAt: to === "CANCELLED" ? now : undefined, deliveredAt: to === "DELIVERED" ? now : undefined, statusHistory: [...hist(o.statusHistory), { status: to, at: now.toISOString(), by: actor.name, note: note || undefined }] } });
    if (r.count !== 1) throw new OrderAdminError("This order was just changed by someone else. Reload and try again.");
    if (to === "CANCELLED") {
      await restoreStock(tx, o, "CANCEL_RESTORE", actor.id);
      for (const u of o.couponUsages) await tx.coupon.updateMany({ where: { id: u.couponId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
      await tx.couponUsage.deleteMany({ where: { orderId } });
      await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "FAILED" } });
    }
    if (to === "DELIVERED") await tx.payment.updateMany({ where: { orderId, method: "COD", status: "PENDING" }, data: { status: "PAID", paidAt: now } });
    return o;
  }, { timeout: 15_000 });
  await notify(o, `Your order is now ${label(to)}`);
  return o;
}

/** Refund a payment (full or partial). A full refund of a live order also marks it REFUNDED and can return items to stock. */
export async function refundPayment(paymentId: string, opts: { amount?: number; restock: boolean; note?: string }, actor: Actor) {
  const o = await prisma.$transaction(async (tx) => {
    const p = await tx.payment.findUnique({ where: { id: paymentId }, include: { order: { include: { items: true } } } });
    if (!p) throw new OrderAdminError("Payment not found.");
    if (p.status !== "PAID") throw new OrderAdminError("Only paid payments can be refunded.");
    const left = Math.round((Number(p.amount) - Number(p.refundedAmount)) * 100) / 100;
    const amt = Math.round((opts.amount ?? left) * 100) / 100;
    if (!(amt > 0) || amt > left) throw new OrderAdminError(`Enter an amount between 0.01 and ${left}.`);
    const full = amt >= left;
    const r = await tx.payment.updateMany({ where: { id: paymentId, status: "PAID", refundedAmount: p.refundedAmount }, data: { refundedAmount: { increment: amt }, status: full ? "REFUNDED" : "PAID" } });
    if (r.count !== 1) throw new OrderAdminError("This payment was just changed. Reload and try again.");
    const ord = p.order, live = ord.status !== "CANCELLED" && ord.status !== "REFUNDED";
    if (full && live) {
      const now = new Date();
      await tx.order.update({ where: { id: ord.id }, data: { status: "REFUNDED", statusHistory: [...hist(ord.statusHistory), { status: "REFUNDED", at: now.toISOString(), by: actor.name, note: opts.note || undefined }] } });
      if (opts.restock) await restoreStock(tx, ord, ord.status === "DELIVERED" ? "RETURN" : "CANCEL_RESTORE", actor.id);
    }
    return { ord, amt, full };
  }, { timeout: 15_000 });
  await notify(o.ord, `A refund of Rs. ${o.amt.toLocaleString()} was issued`);
  return o;
}

export async function setPaymentStatus(paymentId: string, to: "PAID" | "FAILED" | "PENDING", actor: Actor, transactionId?: string) {
  const p = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!p) throw new OrderAdminError("Payment not found.");
  if (p.status === "REFUNDED" || Number(p.refundedAmount) > 0) throw new OrderAdminError("A refunded payment can't be changed.");
  await prisma.payment.update({ where: { id: paymentId }, data: { status: to, paidAt: to === "PAID" ? new Date() : null, verifiedById: to === "PAID" ? actor.id : null, transactionId: transactionId || p.transactionId } });
}
