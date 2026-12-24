"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { customerSchema, fd } from "@/lib/validations/admin";
import { msg } from "@/lib/admin-utils";
import type { FormState } from "@/lib/auth/types";

export async function updateCustomerAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requirePermission("customers.update"); const id = String(f.get("id"));
  const p = customerSchema.safeParse(fd(f)); if (!p.success) return { error: "Please fix the highlighted fields.", fieldErrors: p.error.flatten().fieldErrors };
  if (await prisma.user.findFirst({ where: { email: p.data.email, id: { not: id } } })) return { fieldErrors: { email: ["Email already in use"] } };
  await prisma.user.updateMany({ where: { id, roleId: null }, data: { name: p.data.name, email: p.data.email, phone: p.data.phone ?? null } });
  await audit({ userId: u.id, action: "customer.update", entity: "User", entityId: id }); return { success: "Customer updated." };
}
export async function toggleBlockAction(id: string) {
  const u = await requirePermission("customers.update"); const c = await prisma.user.findFirst({ where: { id, roleId: null, deletedAt: null } });
  if (!c) redirect(`/admin/customers?${msg("Customer not found", "err")}`);
  const to = c.status === "ACTIVE" ? "BLOCKED" : "ACTIVE"; await prisma.user.update({ where: { id }, data: { status: to } });
  await audit({ userId: u.id, action: `customer.${to === "BLOCKED" ? "block" : "unblock"}`, entity: "User", entityId: id });
  redirect(`/admin/customers/${id}?${msg(to === "BLOCKED" ? "Customer blocked. They are signed out and cannot log in." : "Customer unblocked")}`);
}
/** Order records must be kept for accounting, so deletion anonymises the person instead of erasing orders. */
export async function deleteCustomerAction(id: string) {
  const u = await requirePermission("customers.delete"); const c = await prisma.user.findFirst({ where: { id, roleId: null, deletedAt: null } });
  if (!c) redirect(`/admin/customers?${msg("Customer not found", "err")}`);
  await prisma.$transaction([
    prisma.address.deleteMany({ where: { userId: id } }), prisma.cartItem.deleteMany({ where: { cart: { userId: id } } }), prisma.cart.deleteMany({ where: { userId: id } }),
    prisma.wishlistItem.deleteMany({ where: { wishlist: { userId: id } } }), prisma.wishlist.deleteMany({ where: { userId: id } }), prisma.notification.deleteMany({ where: { userId: id } }),
    prisma.prescriptionFile.deleteMany({ where: { prescription: { userId: id } } }), prisma.prescription.deleteMany({ where: { userId: id, orders: { none: {} } } }),
    prisma.user.update({ where: { id }, data: { deletedAt: new Date(), status: "BLOCKED", name: "Deleted customer", email: `deleted-${id}@deleted.invalid`, phone: null, passwordHash: await bcrypt.hash(randomBytes(24).toString("hex"), 10), resetTokenHash: null, resetTokenExpires: null } }),
  ]);
  await audit({ userId: u.id, action: "customer.delete", entity: "User", entityId: id }); revalidatePath("/admin/customers");
  redirect(`/admin/customers?${msg("Customer deleted. Order records were kept without personal details.")}`);
}

// ---------- prescriptions ----------
export async function reviewPrescriptionAction(f: FormData) {
  const u = await requirePermission("prescriptions.verify"); const id = String(f.get("id")), decision = String(f.get("decision")), notes = String(f.get("notes") ?? "").trim().slice(0, 1000);
  const go = (m: string, k: "ok" | "err" = "ok") => redirect(`/admin/prescriptions/${id}?${msg(m, k)}`);
  if (!["approve", "reject"].includes(decision)) go("Invalid decision", "err");
  if (decision === "reject" && !notes) go("Add a note explaining the rejection", "err");
  const status = decision === "approve" ? "APPROVED" : "REJECTED";
  const r = await prisma.prescription.updateMany({ where: { id, status: "PENDING" }, data: { status, notes: notes || null, verifiedById: u.id, verifiedAt: new Date() } });
  if (r.count !== 1) go("This prescription was already reviewed", "err");
  const rx = await prisma.prescription.findUniqueOrThrow({ where: { id } });
  await prisma.notification.create({ data: { userId: rx.userId, title: `Your prescription was ${status.toLowerCase()}`, body: notes || undefined, link: "/account/prescriptions" } });
  await audit({ userId: u.id, action: `prescription.${decision}`, entity: "Prescription", entityId: id }); go(`Prescription ${status.toLowerCase()}`);
}
export async function linkPrescriptionAction(f: FormData) {
  const u = await requirePermission("prescriptions.verify"); const id = String(f.get("id")), orderId = String(f.get("orderId"));
  const rx = await prisma.prescription.findFirst({ where: { id, status: "APPROVED" } });
  const ok = rx && (await prisma.order.updateMany({ where: { id: orderId, userId: rx.userId }, data: { prescriptionId: id } })).count === 1;
  if (!ok) redirect(`/admin/prescriptions/${id}?${msg("Only approved prescriptions can be linked to that customer's orders", "err")}`);
  await audit({ userId: u.id, action: "prescription.link", entity: "Prescription", entityId: id, meta: { orderId } });
  redirect(`/admin/prescriptions/${id}?${msg("Linked to order")}`);
}
