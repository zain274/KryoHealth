import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { sha256 } from "@/lib/auth/pv";
import { sendMail } from "@/lib/mail";

const MAX_FAILS = 5, LOCK_MS = 15 * 60_000, RESET_MS = 60 * 60_000;
const DUMMY_HASH = bcrypt.hashSync("timing-equalizer-not-a-real-password", 12);
const INVALID = "Invalid email or password.";

export async function registerCustomer(i: { name: string; email: string; phone?: string; password: string }) {
  if (await prisma.user.findUnique({ where: { email: i.email } })) return { ok: false as const, error: "An account with this email already exists." };
  const user = await prisma.user.create({
    data: { name: i.name, email: i.email, phone: i.phone || null, passwordHash: await bcrypt.hash(i.password, 12) },
  });
  return { ok: true as const, user };
}

export async function authenticate(email: string, password: string, adminOnly: boolean) {
  const u = await prisma.user.findFirst({ where: { email, deletedAt: null }, include: { role: true } });
  if (!u) { await bcrypt.compare(password, DUMMY_HASH); return { ok: false as const, error: INVALID }; } // equalize timing
  if (u.lockedUntil && u.lockedUntil > new Date()) return { ok: false as const, error: "Too many failed attempts. Try again in 15 minutes." };
  if (!(await bcrypt.compare(password, u.passwordHash))) {
    const fails = u.failedLogins + 1;
    await prisma.user.update({ where: { id: u.id }, data: fails >= MAX_FAILS ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) } : { failedLogins: fails } });
    return { ok: false as const, error: INVALID };
  }
  if (u.status !== "ACTIVE") return { ok: false as const, error: "This account is disabled. Please contact support." };
  if (adminOnly && !u.roleId) return { ok: false as const, error: INVALID }; // customers get no hint that admin exists
  await prisma.user.update({ where: { id: u.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  return { ok: true as const, user: { id: u.id, name: u.name, passwordHash: u.passwordHash, roleKey: u.role?.key ?? null } };
}

export async function requestPasswordReset(email: string, origin: string) {
  const u = await prisma.user.findFirst({ where: { email, deletedAt: null, status: "ACTIVE" } });
  if (!u) return; // caller shows the same message either way
  const token = randomBytes(32).toString("hex");
  await prisma.user.update({ where: { id: u.id }, data: { resetTokenHash: sha256(token), resetTokenExpires: new Date(Date.now() + RESET_MS) } });
  await sendMail({ to: u.email, subject: "Reset your KryoHealth password",
    text: `Use this link within 1 hour to reset your password:\n${origin}/reset-password?token=${token}\n\nIf you did not request this, ignore this email.` });
}

export async function resetPassword(token: string, password: string) {
  const u = await prisma.user.findFirst({ where: { resetTokenHash: sha256(token), resetTokenExpires: { gt: new Date() }, deletedAt: null } });
  if (!u) return { ok: false as const, error: "This reset link is invalid or has expired." };
  await prisma.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(password, 12), resetTokenHash: null, resetTokenExpires: null, failedLogins: 0, lockedUntil: null } });
  return { ok: true as const, userId: u.id };
}
