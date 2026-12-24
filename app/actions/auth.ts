"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/auth/types";
import { createSession, destroySession } from "@/lib/auth/session";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/auth/redirect";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { loginSchema, registerSchema, forgotSchema, resetSchema } from "@/lib/validations/auth";
import { authenticate, registerCustomer, requestPasswordReset, resetPassword } from "@/lib/services/auth.service";

const ip = () => headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
const data = (f: FormData) => Object.fromEntries(f.entries());
const bad = (e: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }): FormState => ({ fieldErrors: e.flatten().fieldErrors });
const throttled = (s: number): FormState => ({ error: `Too many attempts. Try again in ${Math.ceil(s / 60)} min.` });

async function doLogin(f: FormData, adminOnly: boolean): Promise<FormState> {
  const p = loginSchema.safeParse(data(f));
  if (!p.success) return bad(p.error);
  const a = rateLimit(`login:ip:${ip()}`, 20, 15 * 60_000), b = rateLimit(`login:${p.data.email}`, 8, 15 * 60_000);
  if (!a.ok || !b.ok) return throttled(!a.ok ? a.retryAfter : (b as { retryAfter: number }).retryAfter);
  const r = await authenticate(p.data.email, p.data.password, adminOnly);
  if (!r.ok) { await audit({ action: "login.failed", entity: "User", meta: { email: p.data.email, adminOnly } }); return { error: r.error }; }
  await createSession(r.user);
  await audit({ userId: r.user.id, action: "login.success", entity: "User", entityId: r.user.id });
  redirect(safeNext(f.get("next")) ?? (r.user.roleKey ? "/admin" : "/account"));
}
export const loginAction = async (_: FormState, f: FormData) => doLogin(f, false);
export const adminLoginAction = async (_: FormState, f: FormData) => doLogin(f, true);

export async function registerAction(_: FormState, f: FormData): Promise<FormState> {
  const p = registerSchema.safeParse(data(f));
  if (!p.success) return bad(p.error);
  const rl = rateLimit(`register:${ip()}`, 5, 60 * 60_000);
  if (!rl.ok) return throttled(rl.retryAfter);
  const r = await registerCustomer(p.data);
  if (!r.ok) return { fieldErrors: { email: [r.error] } };
  await createSession({ id: r.user.id, roleKey: null, passwordHash: r.user.passwordHash });
  await audit({ userId: r.user.id, action: "register", entity: "User", entityId: r.user.id });
  redirect(safeNext(f.get("next")) ?? "/account");
}

export async function forgotPasswordAction(_: FormState, f: FormData): Promise<FormState> {
  const p = forgotSchema.safeParse(data(f));
  if (!p.success) return bad(p.error);
  const rl = rateLimit(`forgot:${ip()}`, 5, 60 * 60_000);
  if (!rl.ok) return throttled(rl.retryAfter);
  const h = headers();
  const origin = process.env.APP_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  await requestPasswordReset(p.data.email, origin);
  return { success: "If an account exists for that email, a reset link has been sent." };
}

export async function resetPasswordAction(_: FormState, f: FormData): Promise<FormState> {
  const p = resetSchema.safeParse(data(f));
  if (!p.success) return bad(p.error);
  const rl = rateLimit(`reset:${ip()}`, 10, 60 * 60_000);
  if (!rl.ok) return throttled(rl.retryAfter);
  const r = await resetPassword(p.data.token, p.data.password);
  if (!r.ok) return { error: r.error };
  await audit({ userId: r.userId, action: "password.reset", entity: "User", entityId: r.userId });
  redirect("/login?reset=1");
}

export async function logoutAction(f: FormData) {
  const u = await getCurrentUser();
  destroySession();
  if (u) await audit({ userId: u.id, action: "logout", entity: "User", entityId: u.id });
  redirect(f.get("to") === "admin" ? "/admin/login" : "/");
}
