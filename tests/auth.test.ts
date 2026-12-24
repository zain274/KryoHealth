import assert from "node:assert/strict";
process.env.AUTH_SECRET = "x".repeat(40);
import { signSession, verifySession } from "../lib/auth/token";
import { safeNext } from "../lib/auth/redirect";
import { pwdVersion } from "../lib/auth/pv";
import { registerSchema, resetSchema } from "../lib/validations/auth";
import { rateLimit } from "../lib/rate-limit";
import { ROLE_PERMISSIONS, PERMISSIONS } from "../lib/permissions";

(async () => {
  const t = await signSession({ sub: "u1", role: "ADMIN", pv: "abc" }, 60);
  assert.deepEqual(await verifySession(t), { sub: "u1", role: "ADMIN", pv: "abc" });
  assert.equal(await verifySession(t.slice(0, -2) + "xx"), null, "tampered token rejected");
  assert.equal(await verifySession(await signSession({ sub: "u1", role: null, pv: "a" }, -10)), null, "expired rejected");
  assert.equal(await verifySession(undefined), null);
  process.env.AUTH_SECRET = "y".repeat(40);
  assert.equal(await verifySession(t), null, "wrong secret rejected");

  assert.equal(safeNext("/admin/orders"), "/admin/orders");
  for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "javascript:1", 5, null]) assert.equal(safeNext(bad), null, String(bad));

  assert.notEqual(pwdVersion("hash1"), pwdVersion("hash2"));
  const ok = { name: "Fida Ahmed", email: " Fida@Example.COM ", phone: "", password: "Strong#Pass1", confirmPassword: "Strong#Pass1" };
  const r = registerSchema.safeParse(ok); assert.ok(r.success && r.data.email === "fida@example.com");
  for (const pw of ["short1A", "alllowercase123", "ALLUPPERCASE123", "NoDigitsHereAtAll"]) assert.ok(!registerSchema.safeParse({ ...ok, password: pw, confirmPassword: pw }).success, pw);
  assert.ok(!registerSchema.safeParse({ ...ok, confirmPassword: "Different1Pass" }).success);
  assert.ok(!resetSchema.safeParse({ token: "short", password: "Strong#Pass1", confirmPassword: "Strong#Pass1" }).success);

  for (let i = 0; i < 3; i++) assert.ok(rateLimit("k", 3, 1000).ok);
  assert.ok(!rateLimit("k", 3, 1000).ok, "4th blocked");
  assert.ok(rateLimit("other", 3, 1000).ok);

  assert.equal(ROLE_PERMISSIONS.SUPER_ADMIN.length, PERMISSIONS.length);
  assert.ok(!ROLE_PERMISSIONS.ADMIN.includes("users.manage"));
  assert.ok(!ROLE_PERMISSIONS.CONTENT_MANAGER.includes("orders.update"));
  console.log("ALL AUTH TESTS PASSED");
})().catch((e) => { console.error(e); process.exit(1); });
