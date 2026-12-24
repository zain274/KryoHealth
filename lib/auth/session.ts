import { cookies } from "next/headers";
import { COOKIE, signSession, verifySession, ADMIN_TTL, CUSTOMER_TTL } from "./token";
import { pwdVersion } from "./pv";

export async function createSession(user: { id: string; roleKey: string | null; passwordHash: string }) {
  const ttl = user.roleKey ? ADMIN_TTL : CUSTOMER_TTL;
  const token = await signSession({ sub: user.id, role: user.roleKey, pv: pwdVersion(user.passwordHash) }, ttl);
  cookies().set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: ttl,
  });
}
export const destroySession = () => cookies().delete(COOKIE);
export const readSession = () => verifySession(cookies().get(COOKIE)?.value);
