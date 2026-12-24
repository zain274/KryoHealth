import assert from "node:assert/strict";
import { parseCsv, toCsv } from "../lib/csv";
import { sniff, IMAGE_URL, envClean, cloudinaryHint, saveImage, UploadError } from "../lib/storage";
import { resolveRange, zoned, tzOffset } from "../lib/services/analytics";
import { decrypt, encrypt } from "../lib/crypto";
import { parseGroup } from "../lib/settings-schema";
import { parseLinks } from "../lib/services/settings";

const rows = [["name", "note"], ['He said "hi", ok', "=SUM(A1)"], ["plain", "line1\nline2"], ["neg", -5 as unknown as string]];
const csv = toCsv(rows);
assert.ok(csv.includes("'=SUM(A1)"), "formula neutralised");
assert.ok(csv.includes(",-5"), "numbers untouched");
const back = parseCsv(csv);
assert.equal(back[1][0], 'He said "hi", ok'); assert.equal(back[2][1], "line1\nline2"); assert.equal(back.length, 4);
assert.deepEqual(parseCsv("a,b\r\n1,2\r\n\r\n"), [["a", "b"], ["1", "2"]]);

assert.equal(sniff(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))?.ext, "jpg");
assert.equal(sniff(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0]))?.ext, "png");
assert.equal(sniff(new TextEncoder().encode("<?php echo 1; ?>")), null, "script rejected");
assert.equal(sniff(new TextEncoder().encode("<svg onload=alert(1)>")), null, "svg rejected");
assert.ok(IMAGE_URL.test("https://res.cloudinary.com/demo/image/upload/a.jpg"));
assert.ok(IMAGE_URL.test("/uploads/abc123.png")); assert.ok(IMAGE_URL.test("/products/vitamin-d3.png"));
for (const bad of ["https://evil.com/a.jpg", "javascript:alert(1)", "/uploads/../etc/passwd", "/products/../x.png", "/other/a.png", "//evil.com/a.png", "/uploads/a b.png"]) assert.ok(!IMAGE_URL.test(bad), bad);

const r = resolveRange("custom", "2026-01-01", "2026-01-31"); assert.equal(r.range, "custom"); assert.ok(r.end > r.start);
assert.equal(resolveRange("custom", "garbage", undefined).range, "30d");
assert.equal(resolveRange("custom", "2026-02-01", "2026-01-01").range, "30d", "reversed range falls back");
assert.equal(resolveRange("7d").range, "7d"); assert.equal(resolveRange("nonsense").range, "30d");
assert.equal(tzOffset("Asia/Karachi", new Date("2026-06-01T00:00:00Z")), 5 * 3600_000);
assert.equal(zoned("2026-03-01", "00:00:00", "Asia/Karachi").toISOString(), "2026-02-28T19:00:00.000Z");
assert.equal(zoned("2026-07-01", "00:00:00", "America/New_York").toISOString(), "2026-07-01T04:00:00.000Z", "DST aware");
process.env.AUTH_SECRET = "k".repeat(40); const enc = encrypt("smtp-pass!"); assert.notEqual(enc, "smtp-pass!"); assert.equal(decrypt(enc), "smtp-pass!");
assert.equal(decrypt(enc.slice(0, -3) + "AAA"), null, "tampered ciphertext rejected"); assert.equal(decrypt("plain"), null);
const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
let g = parseGroup("social", form({ "social.facebook": "https://facebook.com/kryo", "social.instagram": "javascript:alert(1)", "social.youtube": "http://insecure.com" }));
assert.equal(g.values["social.facebook"], "https://facebook.com/kryo"); assert.ok(g.errors["social.instagram"] && g.errors["social.youtube"], "non-https urls rejected");
g = parseGroup("email", form({ "smtp.port": "99999", "email.fromEmail": "nope", "smtp.password": "", "email.orderConfirmation": "on" }));
assert.ok(g.errors["smtp.port"] && g.errors["email.fromEmail"]); assert.ok(!("smtp.password" in g.values), "blank secret keeps the old one"); assert.equal(g.values["email.orderConfirmation"], "1"); assert.equal(g.values["email.notifications"], "0", "unchecked box saves 0");
g = parseGroup("general", form({ "site.timezone": "Mars/Base", "site.logo": "https://evil.com/x.png" })); assert.ok(g.errors["site.timezone"] && g.errors["site.logo"]);
assert.deepEqual(parseGroup("nonexistent", form({ a: "b" })).values, {}, "unknown group saves nothing");
assert.deepEqual(parseLinks("Shop|/shop\nEvil|//evil.com\nJs|javascript:1\nOk|https://a.com\nbad"), [{ label: "Shop", href: "/shop" }, { label: "Ok", href: "https://a.com" }]);
assert.equal(envClean(` "abc123"\n`), "abc123"); assert.equal(envClean("'k'"), "k"); assert.equal(envClean(undefined), "");
assert.match(cloudinaryHint(401, "Invalid Signature abc"), /API_SECRET/); assert.match(cloudinaryHint(401, "Invalid api_key 123"), /API_KEY/);
assert.match(cloudinaryHint(400, "Invalid cloud_name foo"), /CLOUD_NAME/); assert.match(cloudinaryHint(500), /HTTP 500/);
// saveImage against a mocked Cloudinary
(async () => {
const png = new File([Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5, 6, 7, 8])], "a.png", { type: "image/png" });
Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: ' "demo" ', CLOUDINARY_API_KEY: "key1", CLOUDINARY_API_SECRET: "sec1" });
const realFetch = globalThis.fetch; let seen = "";
globalThis.fetch = (async (url: string, init: { body: FormData }) => { seen = url + "|" + init.body.get("api_key") + "|" + init.body.get("signature"); return new Response(JSON.stringify({ error: { message: "Invalid Signature xyz" } }), { status: 401 }); }) as never;
await assert.rejects(() => saveImage(png), (e: unknown) => e instanceof UploadError && /API_SECRET/.test(e.message));
assert.ok(seen.startsWith("https://api.cloudinary.com/v1_1/demo/image/upload|key1|"), "env values cleaned before use: " + seen);
globalThis.fetch = (async () => new Response(JSON.stringify({ secure_url: "https://res.cloudinary.com/demo/image/upload/v1/kryohealth/x.png" }), { status: 200 })) as never;
assert.equal(await saveImage(png), "https://res.cloudinary.com/demo/image/upload/v1/kryohealth/x.png");
globalThis.fetch = (async () => { throw new Error("ENOTFOUND"); }) as never;
await assert.rejects(() => saveImage(png), (e: unknown) => e instanceof UploadError && /reach Cloudinary/.test(e.message));
globalThis.fetch = realFetch;
console.log("ALL LIB TESTS PASSED");
})().catch((e) => { console.error(e); process.exit(1); });
