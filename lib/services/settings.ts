import * as React from "react";
import { unstable_noStore as noStore } from "next/cache";
import { prisma } from "@/lib/prisma";
// React.cache exists in the Next.js server runtime; plain Node (tests, scripts) just calls through.
const cache: <T extends (...a: never[]) => unknown>(f: T) => T = (React as unknown as { cache?: <T>(f: T) => T }).cache ?? ((f) => f);
export const DEFAULTS: Record<string, string> = {
  "site.name": "KryoHealth Medical Store", "site.tagline": "Your Health, Our Priority", "site.description": "Professional healthcare products delivered conveniently.",
  "contact.phone": "+92 300 1234567", "contact.email": "info@kryohealth.pk", "contact.address": "Karachi, Pakistan",
  "site.currency": "PKR", "site.timezone": "Asia/Karachi", "shipping.freeThreshold": "3000",
  "email.orderConfirmation": "1", "email.notifications": "1", "seo.robotsIndex": "1", "smtp.port": "587",
  "footer.quickLinks": "Shop|/shop\nAbout Us|/about-us\nContact Us|/contact-us\nFAQ|/faq\nBlog|/blog\nTrack Order|/track-order",
  "footer.careLinks": "Shipping Policy|/shipping-policy\nReturn Policy|/return-policy\nRefund Policy|/refund-policy\nPrivacy Policy|/privacy-policy\nTerms & Conditions|/terms-and-conditions\nPrescription Policy|/prescription-policy",
};
/** Cached per request. Falls back to defaults if the database is unreachable (e.g. during a build). */
export const getSettings = cache(async () => {
  noStore(); // settings are edited live, never bake them into a static page
  try {
    const rows = await prisma.siteSetting.findMany();
    return { ...DEFAULTS, ...Object.fromEntries(rows.filter((r) => r.value != null && r.value !== "").map((r) => [r.key, r.value as string])) } as Record<string, string>;
  } catch { return { ...DEFAULTS }; }
});
export async function saveSettings(group: string, values: Record<string, string>) {
  await prisma.$transaction(Object.entries(values).map(([key, value]) => prisma.siteSetting.upsert({ where: { key }, update: { value, group }, create: { key, value, group } })));
}
/** "Label|/path" lines -> links. Only same-site paths or https URLs are kept. */
export const parseLinks = (raw: string) => raw.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter(([a, b]) => a && b && /^(\/|https:\/\/)/.test(b) && !b.startsWith("//")).slice(0, 20).map(([label, href]) => ({ label, href }));
