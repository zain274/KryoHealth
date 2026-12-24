import { sniff } from "@/lib/storage";
export const RX_MAX = 4 * 1024 * 1024;
/** Type from file bytes only: JPG, PNG, WebP or PDF. */
export function sniffDoc(b: Uint8Array): { ext: string; mime: string } | null {
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return { ext: "pdf", mime: "application/pdf" };
  return sniff(b);
}
