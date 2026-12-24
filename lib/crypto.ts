import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
// Encrypts secrets stored in SiteSetting (e.g. the SMTP password). Key is derived from AUTH_SECRET, so rotating it invalidates stored secrets.
const key = () => createHash("sha256").update(`kryohealth:settings:${process.env.AUTH_SECRET ?? ""}`).digest();
export function encrypt(text: string) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return `v1:${Buffer.concat([iv, c.getAuthTag(), enc]).toString("base64")}`;
}
export function decrypt(v: string): string | null {
  try {
    if (!v.startsWith("v1:")) return null; const b = Buffer.from(v.slice(3), "base64");
    const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
  } catch { return null; }
}
