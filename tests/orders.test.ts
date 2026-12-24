import assert from "node:assert/strict";
process.env.DATABASE_URL = "mysql://u:p@h:1/d";
import { NEXT, pickable } from "../lib/services/order-admin";
const all = Object.keys(NEXT) as (keyof typeof NEXT)[];
assert.deepEqual(NEXT.CANCELLED, []); assert.deepEqual(NEXT.REFUNDED, []);
assert.ok(!NEXT.SHIPPED.includes("CANCELLED"), "cannot cancel once shipped");
assert.ok(!NEXT.PENDING.includes("DELIVERED"), "cannot skip states");
assert.deepEqual(pickable("DELIVERED"), [], "refund is not a plain status pick");
// every non-terminal state can reach DELIVERED or CANCELLED (no dead ends)
for (const s of all) { if (!NEXT[s].length) continue; const seen = new Set<string>([s]); const q = [s as string]; while (q.length) { const c = q.pop()!; for (const n of NEXT[c as keyof typeof NEXT]) if (!seen.has(n)) { seen.add(n); q.push(n); } } assert.ok(seen.has("DELIVERED") || seen.has("CANCELLED"), s); }
console.log("ALL ORDER TESTS PASSED");
