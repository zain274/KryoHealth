import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/services/settings";
export default async function robots(): Promise<MetadataRoute.Robots> {
  if ((await getSettings())["seo.robotsIndex"] === "0") return { rules: [{ userAgent: "*", disallow: "/" }] };
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/checkout", "/cart", "/api"] }], sitemap: `${base}/sitemap.xml` };
}
