import { slugify } from "@/lib/utils";
/** Returns `base`, or `base-2`, `base-3`… until `exists` says it is free. */
export async function uniqueSlug(base: string, exists: (s: string) => Promise<boolean>) {
  const root = slugify(base) || "item"; let s = root, n = 1;
  while (await exists(s)) s = `${root}-${++n}`;
  return s;
}
export const msg = (m: string, kind: "ok" | "err" = "ok") => `msg=${encodeURIComponent(m)}&kind=${kind}`;
