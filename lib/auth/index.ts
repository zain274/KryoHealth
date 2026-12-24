import { cache } from "react";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Permission } from "@/lib/permissions";
import { readSession } from "./session";
import { pwdVersion } from "./pv";

export type AuthUser = {
  id: string; email: string; name: string; phone: string | null;
  roleKey: string | null; permissions: string[];
};

/** Loads the user from the DB on every request, so blocking a user or changing a role takes effect immediately. */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const s = await readSession();
  if (!s) return null;
  const u = await prisma.user.findFirst({
    where: { id: s.sub, deletedAt: null, status: "ACTIVE" },
    include: { role: { include: { permissions: { include: { permission: true } } } } },
  });
  if (!u || pwdVersion(u.passwordHash) !== s.pv) return null;
  return {
    id: u.id, email: u.email, name: u.name, phone: u.phone,
    roleKey: u.role?.key ?? null,
    permissions: u.role?.permissions.map((rp) => rp.permission.key) ?? [],
  };
});

export const isAdmin = (u: AuthUser | null): u is AuthUser => !!u?.roleKey;
export const hasPermission = (u: AuthUser | null, p: Permission) =>
  !!u?.roleKey && (u.roleKey === "SUPER_ADMIN" || u.permissions.includes(p));

export async function requireUser(next = "/account") {
  const u = await getCurrentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}
export async function requireAdmin() {
  const u = await getCurrentUser();
  if (!isAdmin(u)) redirect("/admin/login");
  return u;
}
/** Use at the top of every admin page and server action. */
export async function requirePermission(p: Permission) {
  const u = await requireAdmin();
  if (!hasPermission(u, p)) redirect(`/admin?denied=${encodeURIComponent(p)}`);
  return u;
}
/** Use in Route Handlers: returns the user or a ready 401/403 response. */
export async function guardApi(p?: Permission): Promise<{ user: AuthUser } | { error: NextResponse }> {
  const u = await getCurrentUser();
  if (!u) return { error: NextResponse.json({ error: "Unauthenticated" }, { status: 401 }) };
  if (p && !hasPermission(u, p)) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { user: u };
}
