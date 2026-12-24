import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getSettings } from "@/lib/services/settings";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const name = s["site.name"];
  return {
    title: { default: s["seo.title"] || `${name} | ${s["site.tagline"]}`, template: `%s | ${name}` },
    description: s["seo.description"] || s["site.description"],
    keywords: s["seo.keywords"] || undefined,
    icons: s["site.favicon"] ? { icon: s["site.favicon"] } : undefined,
    openGraph: { siteName: name, title: s["seo.title"] || name, description: s["seo.description"] || s["site.description"], images: s["seo.ogImage"] ? [s["seo.ogImage"]] : undefined },
    robots: s["seo.robotsIndex"] === "0" ? { index: false, follow: false } : undefined,
  };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#073B66" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
