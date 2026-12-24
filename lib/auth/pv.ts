import { createHash } from "node:crypto";
// Fingerprint of the password hash: changing/resetting a password invalidates every existing session.
export const pwdVersion = (hash: string) => createHash("sha256").update(hash).digest("hex").slice(0, 16);
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
