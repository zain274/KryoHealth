// Edge-safe (used by middleware): jose only, no Node APIs.
import { SignJWT, jwtVerify } from "jose";

export const COOKIE = "kh_session";
export const CUSTOMER_TTL = 60 * 60 * 24 * 7; // 7 days
export const ADMIN_TTL = 60 * 60 * 8; // 8 hours
export type SessionPayload = { sub: string; role: string | null; pv: string };

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set and at least 32 characters.");
  return new TextEncoder().encode(s);
}

export async function signSession(p: SessionPayload, ttl: number) {
  return new SignJWT({ role: p.role, pv: p.pv })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setIssuedAt()
    .setExpirationTime(`${ttl}s`)
    .sign(key());
}

export async function verifySession(token?: string | null): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.pv !== "string") return null;
    return { sub: payload.sub, role: (payload.role as string | null) ?? null, pv: payload.pv };
  } catch {
    return null;
  }
}
