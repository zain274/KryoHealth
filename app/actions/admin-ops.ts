"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { applyStock, InventoryError } from "@/lib/services/inventory";
import { fd, methodSchema, supplierSchema, taxSchema, zoneSchema } from "@/lib/validations/admin";
import { msg } from "@/lib/admin-utils";
import type { FormState } from "@/lib/auth/types";

const flat = (e: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }): FormState => ({ error: "Please fix the highlighted fields.", fieldErrors: e.flatten().fieldErrors });
const list = (s?: string) => (s ? [...new Set(s.split(",").map((x) => x.trim()).filter(Boolean))].slice(0, 100) : null);
const refresh = () => revalidatePath("/", "layout");
const D = (n: number) => new Prisma.Decimal(n);

// ---------- shipping ----------
export async function saveZoneAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("shipping.manage"); const id = String(f.get("id") ?? "") || null;
  const p = zoneSchema.safeParse(fd(f)); if (!p.success) return flat(p.error);
  const data = { name: p.data.name, provinces: list(p.data.provinces) ?? Prisma.JsonNull, cities: list(p.data.cities) ?? Prisma.JsonNull, isActive: p.data.isActive };
  const z = id ? await prisma.shippingZone.update({ where: { id }, data }) : await prisma.shippingZone.create({ data });
  await audit({ userId: u.id, action: id ? "zone.update" : "zone.create", entity: "ShippingZone", entityId: z.id }); refresh();
  if (!id) redirect(`/admin/shipping/${z.id}?${msg("Zone created. Now add a shipping method.")}`); return { success: "Zone saved." };
}
export async function deleteZoneAction(id: string) { const u = await requirePermission("shipping.manage"); const n = await prisma.order.count({ where: { shippingMethod: { zoneId: id } } });
  if (n) { await prisma.shippingMethod.updateMany({ where: { zoneId: id }, data: { isActive: false } }); await prisma.shippingZone.update({ where: { id }, data: { isActive: false } }); await audit({ userId: u.id, action: "zone.archive", entity: "ShippingZone", entityId: id }); refresh(); redirect(`/admin/shipping?${msg("Zone has past orders, so it was deactivated instead of deleted")}`); }
  await prisma.shippingMethod.deleteMany({ where: { zoneId: id } }); await prisma.shippingZone.delete({ where: { id } }); await audit({ userId: u.id, action: "zone.delete", entity: "ShippingZone", entityId: id }); refresh(); redirect(`/admin/shipping?${msg("Zone deleted")}`); }
export async function saveMethodAction(f: FormData) {
  const u = await requirePermission("shipping.manage"); const id = String(f.get("id") ?? "") || null; const zoneId = String(f.get("zoneId"));
  const p = methodSchema.safeParse(fd(f)); if (!p.success) redirect(`/admin/shipping/${zoneId}?${msg(Object.values(p.error.flatten().fieldErrors)[0]?.[0] ?? "Invalid method", "err")}`);
  const d = p.data; const data = { name: d.name, charge: D(d.charge), freeThreshold: d.freeThreshold != null ? D(d.freeThreshold) : null, estimatedDaysMin: d.estimatedDaysMin ?? null, estimatedDaysMax: d.estimatedDaysMax ?? null, isActive: d.isActive };
  const m = id ? await prisma.shippingMethod.update({ where: { id }, data }) : await prisma.shippingMethod.create({ data: { ...data, zoneId } });
  await audit({ userId: u.id, action: id ? "shipping.method.update" : "shipping.method.create", entity: "ShippingMethod", entityId: m.id }); refresh(); redirect(`/admin/shipping/${zoneId}?${msg("Method saved")}`);
}
export async function deleteMethodAction(id: string, zoneId: string) { const u = await requirePermission("shipping.manage");
  if (await prisma.order.count({ where: { shippingMethodId: id } })) { await prisma.shippingMethod.update({ where: { id }, data: { isActive: false } }); redirect(`/admin/shipping/${zoneId}?${msg("Method has past orders, so it was deactivated instead of deleted")}`); }
  await prisma.shippingMethod.delete({ where: { id } }); await audit({ userId: u.id, action: "shipping.method.delete", entity: "ShippingMethod", entityId: id }); refresh(); redirect(`/admin/shipping/${zoneId}?${msg("Method deleted")}`); }

// ---------- tax ----------
export async function saveTaxAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("taxes.manage"); const id = String(f.get("id") ?? "") || null;
  const p = taxSchema.safeParse(fd(f)); if (!p.success) return flat(p.error);
  const data = { name: p.data.name, taxClass: p.data.taxClass, rate: D(p.data.rate), region: p.data.region ?? null, isActive: p.data.isActive };
  const t = id ? await prisma.taxRate.update({ where: { id }, data }) : await prisma.taxRate.create({ data });
  await audit({ userId: u.id, action: id ? "tax.update" : "tax.create", entity: "TaxRate", entityId: t.id }); refresh();
  if (!id) redirect(`/admin/taxes?${msg("Tax rate created")}`); return { success: "Tax rate saved." };
}
export async function deleteTaxAction(id: string) { const u = await requirePermission("taxes.manage"); const n = await prisma.product.count({ where: { taxRateId: id, deletedAt: null } });
  if (n) redirect(`/admin/taxes?${msg(`${n} product(s) use this rate. Deactivate it, or change those products first.`, "err")}`);
  await prisma.taxRate.delete({ where: { id } }); await audit({ userId: u.id, action: "tax.delete", entity: "TaxRate", entityId: id }); refresh(); redirect(`/admin/taxes?${msg("Tax rate deleted")}`); }

// ---------- suppliers ----------
export async function saveSupplierAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("suppliers.manage"); const id = String(f.get("id") ?? "") || null;
  const p = supplierSchema.safeParse(fd(f)); if (!p.success) return flat(p.error); const d = p.data;
  const data = { name: d.name, contact: d.contact ?? null, email: d.email ?? null, phone: d.phone ?? null, address: d.address ?? null, isActive: d.isActive };
  const s = id ? await prisma.supplier.update({ where: { id }, data }) : await prisma.supplier.create({ data });
  await audit({ userId: u.id, action: id ? "supplier.update" : "supplier.create", entity: "Supplier", entityId: s.id });
  if (!id) redirect(`/admin/suppliers?${msg("Supplier created")}`); return { success: "Supplier saved." };
}
export async function deleteSupplierAction(id: string) { const u = await requirePermission("suppliers.manage");
  if (await prisma.purchase.count({ where: { supplierId: id } })) { await prisma.supplier.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } }); redirect(`/admin/suppliers?${msg("Supplier has purchase history, so it was archived")}`); }
  await prisma.supplier.delete({ where: { id } }); await audit({ userId: u.id, action: "supplier.delete", entity: "Supplier", entityId: id }); redirect(`/admin/suppliers?${msg("Supplier deleted")}`); }

// ---------- purchases ----------
/** Receives a purchase: records it, adds stock (movement type PURCHASE) and optionally updates product cost prices. One transaction. */
export async function createPurchaseAction(f: FormData) {
  const u = await requirePermission("suppliers.manage"); await requirePermission("inventory.manage");
  const supplierId = String(f.get("supplierId") ?? ""); const skus = f.getAll("sku").map(String), qtys = f.getAll("qty").map(Number), costs = f.getAll("cost").map(Number), batches = f.getAll("batch").map(String), exps = f.getAll("expiry").map(String);
  const fail = (m: string): never => redirect(`/admin/purchases/new?${msg(m, "err")}`);
  if (!(await prisma.supplier.findFirst({ where: { id: supplierId, deletedAt: null } }))) fail("Choose a supplier");
  const lines = skus.map((sku, i) => ({ sku: sku.trim(), qty: qtys[i], cost: costs[i], batch: batches[i]?.trim() || undefined, expiry: exps[i] ? new Date(exps[i]) : undefined })).filter((l) => l.sku);
  if (!lines.length || lines.length > 100) fail("Add at least one item");
  for (const l of lines) if (!Number.isInteger(l.qty) || l.qty <= 0 || !(l.cost >= 0) || (l.expiry && isNaN(+l.expiry))) fail(`Check quantity and cost for ${l.sku}`);
  const products = await prisma.product.findMany({ where: { sku: { in: lines.map((l) => l.sku) }, deletedAt: null }, select: { id: true, sku: true } });
  const missing = lines.find((l) => !products.some((p) => p.sku === l.sku)); if (missing) fail(`Unknown SKU: ${missing.sku}`);
  const number = `PO-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${randomBytes(2).toString("hex").toUpperCase()}`;
  try {
    await prisma.$transaction(async (tx) => {
      const total = lines.reduce((s, l) => s + l.qty * l.cost, 0);
      const po = await tx.purchase.create({ data: { purchaseNumber: number, supplierId, total: D(Math.round(total * 100) / 100), note: String(f.get("note") ?? "").slice(0, 300) || null, receivedAt: new Date() } });
      for (const l of lines) {
        const pid = products.find((p) => p.sku === l.sku)!.id;
        await tx.purchaseItem.create({ data: { purchaseId: po.id, productId: pid, quantity: l.qty, unitCost: D(l.cost), batchNumber: l.batch, expiryDate: l.expiry } });
        await applyStock(tx, { productId: pid, type: "PURCHASE", qty: l.qty, batchNumber: l.batch, expiryDate: l.expiry, reference: number, note: "Purchase received", userId: u.id });
        if (f.get("updateCost") === "on") await tx.product.update({ where: { id: pid }, data: { costPrice: D(l.cost) } });
      }
    }, { timeout: 20_000 });
  } catch (e) { if (e instanceof InventoryError) fail(e.message); throw e; }
  await audit({ userId: u.id, action: "purchase.create", entity: "Purchase", entityId: number, meta: { items: lines.length } }); refresh();
  redirect(`/admin/purchases?${msg(`Purchase ${number} received. Stock updated.`)}`);
}
