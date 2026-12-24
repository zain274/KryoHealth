import { Prisma } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { computeTotals, linesFromCart } from "./pricing";
import { sendMail } from "@/lib/mail";
import { sendOrderConfirmWhatsApp } from "@/lib/whatsapp";

export class OrderError extends Error {}
export type CheckoutInput = {
  firstName: string; lastName: string; email: string; phone: string; addressLine: string; city: string;
  province: string; postalCode?: string; notes?: string; paymentMethod: "COD" | "BANK_TRANSFER" | "ONLINE";
};
const orderNumber = () => `KH-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${randomBytes(3).toString("hex").toUpperCase()}`;

export async function createOrder(userId: string, input: CheckoutInput) {
  const cart = await prisma.cart.findUnique({ where: { userId }, include: { items: { include: { product: { include: { inventory: true, taxRate: true, category: true, images: { take: 1 } } } } } } });
  if (!cart?.items.length) throw new OrderError("Your cart is empty.");

  const order = await prisma.$transaction(async (tx) => {
    // Everything is recomputed here from the database. Nothing from the browser is trusted.
    const lines = linesFromCart(cart);
    for (const l of lines) {
      if (!l.active) throw new OrderError(`${l.name} is no longer available.`);
      if (l.quantity > l.stock) throw new OrderError(l.stock ? `Only ${l.stock} of ${l.name} left in stock.` : `${l.name} is out of stock.`);
    }
    let prescriptionId: string | null = null;
    if (lines.some((l) => l.rx)) {
      const rx = await tx.prescription.findFirst({ where: { userId, status: "APPROVED" }, orderBy: { verifiedAt: "desc" } });
      if (!rx) throw new OrderError("Your cart has prescription-only items. Upload a prescription and wait for pharmacist approval before checkout.");
      prescriptionId = rx.id;
    }
    const t = await computeTotals(lines, cart.couponCode, userId, tx, { province: input.province, city: input.city });
    if (cart.couponCode && t.couponError) throw new OrderError(t.couponError);

    const number = orderNumber();
    const order = await tx.order.create({
      data: {
        orderNumber: number, userId, email: input.email, phone: input.phone, firstName: input.firstName, lastName: input.lastName,
        addressLine: input.addressLine, city: input.city, province: input.province, postalCode: input.postalCode || null, notes: input.notes || null,
        subtotal: t.subtotal, discountTotal: t.discount, shippingTotal: t.shipping, taxTotal: t.tax, grandTotal: t.grandTotal,
        couponCode: t.couponCode, shippingMethodId: t.shippingMethodId, prescriptionId,
        statusHistory: [{ status: "PENDING", at: new Date().toISOString() }],
        items: { create: lines.map((l) => ({ productId: l.productId, name: l.name, sku: l.sku, unitPrice: l.unitPrice, taxRate: l.taxRate, quantity: l.quantity, lineTotal: l.unitPrice * l.quantity })) },
        payments: { create: { method: input.paymentMethod, amount: t.grandTotal, status: "PENDING" } },
      },
    });

    for (const l of lines) {
      // Atomic guard: the UPDATE only succeeds while enough stock remains, so concurrent orders cannot oversell.
      const res = await tx.inventory.updateMany({ where: { productId: l.productId, quantity: { gte: l.quantity } }, data: { quantity: { decrement: l.quantity } } });
      if (res.count !== 1) throw new OrderError(`${l.name} just sold out. Please update your cart.`);
      const inv = await tx.inventory.findUniqueOrThrow({ where: { productId: l.productId } });
      await tx.stockMovement.create({ data: { productId: l.productId, type: "SALE", quantity: -l.quantity, balanceAfter: inv.quantity, reference: number, createdById: userId } });
      await tx.product.update({ where: { id: l.productId }, data: { soldCount: { increment: l.quantity } } });
    }
    if (t.couponId) {
      const res = await tx.coupon.updateMany({ where: { id: t.couponId, OR: [{ usageLimit: null }, { usedCount: { lt: (await tx.coupon.findUniqueOrThrow({ where: { id: t.couponId } })).usageLimit ?? 2_147_483_647 } }] }, data: { usedCount: { increment: 1 } } });
      if (res.count !== 1) throw new OrderError("This coupon has reached its usage limit.");
      await tx.couponUsage.create({ data: { couponId: t.couponId, userId, orderId: order.id, discount: t.discount } });
    }
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    await tx.notification.create({ data: { userId, title: `Order ${number} placed`, body: "We'll update you as it progresses.", link: `/account/orders` } });
    return order;
  }, { timeout: 15_000, maxWait: 10_000 });

  await sendMail({ kind: "order", to: input.email, subject: `KryoHealth order ${order.orderNumber}`, text: `Thanks ${input.firstName}! Your order ${order.orderNumber} total Rs. ${Number(order.grandTotal).toLocaleString()} is confirmed as pending.` });
  await sendOrderConfirmWhatsApp({ orderNumber: order.orderNumber, firstName: input.firstName, phone: input.phone, grandTotal: Number(order.grandTotal) });
  return order;
}
