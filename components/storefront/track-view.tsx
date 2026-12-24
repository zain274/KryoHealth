"use client";
import { useEffect } from "react";
/** Remembers the last 8 viewed product slugs in a cookie (convenience only, not application data). */
export function TrackView({ slug }: { slug: string }) {
  useEffect(() => {
    const cur = decodeURIComponent(document.cookie.split("; ").find((c) => c.startsWith("kh_rv="))?.slice(6) ?? "").split(",").filter(Boolean);
    const next = [slug, ...cur.filter((s) => s !== slug)].slice(0, 8).join(",");
    document.cookie = `kh_rv=${encodeURIComponent(next)}; path=/; max-age=2592000; samesite=lax`;
  }, [slug]);
  return null;
}
