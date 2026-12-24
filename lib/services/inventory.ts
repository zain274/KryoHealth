import type { MovementType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class InventoryError extends Error {}
type Tx = Prisma.TransactionClient;
export type StockOp = { productId: string; type: Extract<MovementType, "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT" | "PURCHASE">; qty: number; batchNumber?: string; expiryDate?: Date; note?: string; reference?: string; userId?: string };

/** The only place admin stock changes. Never lets stock go negative; always writes a StockMovement. */
export async function applyStock(tx: Tx, op: StockOp) {
  if (!Number.isInteger(op.qty) || op.qty < 0 || (op.type !== "ADJUSTMENT" && op.qty === 0)) throw new InventoryError("Enter a valid quantity.");
  const inv = await tx.inventory.upsert({ where: { productId: op.productId }, update: {}, create: { productId: op.productId, quantity: 0 } });
  let delta: number;
  if (op.type === "STOCK_IN" || op.type === "PURCHASE") { delta = op.qty; await tx.inventory.update({ where: { productId: op.productId }, data: { quantity: { increment: op.qty } } }); }
  else if (op.type === "STOCK_OUT") {
    delta = -op.qty;
    const r = await tx.inventory.updateMany({ where: { productId: op.productId, quantity: { gte: op.qty } }, data: { quantity: { decrement: op.qty } } });
    if (r.count !== 1) throw new InventoryError("Not enough stock for that removal.");
  } else {
    delta = op.qty - inv.quantity;
    const r = await tx.inventory.updateMany({ where: { productId: op.productId, quantity: inv.quantity }, data: { quantity: op.qty } });
    if (r.count !== 1) throw new InventoryError("Stock changed while you were editing. Reload and try again.");
  }
  const after = await tx.inventory.findUniqueOrThrow({ where: { productId: op.productId } });
  await tx.stockMovement.create({ data: { productId: op.productId, type: op.type, quantity: delta, balanceAfter: after.quantity, batchNumber: op.batchNumber, expiryDate: op.expiryDate, note: op.note, reference: op.reference, createdById: op.userId } });
  return after.quantity;
}
export const adjustStock = (op: StockOp) => prisma.$transaction((tx) => applyStock(tx, op));

export async function getStockLevels() {
  const rows = await prisma.inventory.findMany({ where: { product: { deletedAt: null } }, include: { product: { select: { id: true, name: true, sku: true, slug: true, status: true, costPrice: true, expiryDate: true, category: { select: { name: true } } } } } });
  return rows.map((r) => ({ ...r, level: r.quantity <= 0 ? "out" as const : r.quantity <= r.minStockAlert ? "low" as const : "ok" as const }));
}
