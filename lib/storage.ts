import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX = 5 * 1024 * 1024;
export class UploadError extends Error {}
/** .env values often carry stray quotes, spaces or newlines. These break Cloudinary signatures, so strip them. */
export const envClean = (v?: string) => (v ?? "").trim().replace(/^["']|["']$/g, "").trim();
/** Cloudinary's own message is safe to show to staff and usually names the exact problem. */
export function cloudinaryHint(status: number, msg?: string) {
  const m = msg ?? "";
  if (/invalid signature/i.test(m)) return "Cloudinary says: Invalid Signature. The CLOUDINARY_API_SECRET does not match the API key. Re-copy both from Cloudinary > Settings > API Keys, with no spaces or quotes, then restart the server.";
  if (/unknown api key|invalid api_key|api key/i.test(m)) return `Cloudinary says: ${m}. The CLOUDINARY_API_KEY is wrong or from a different account. Re-copy it from Cloudinary > Settings > API Keys.`;
  if (/cloud_name|cloud name|invalid cloud/i.test(m)) return `Cloudinary says: ${m}. Check CLOUDINARY_CLOUD_NAME (it is shown at the top of your Cloudinary dashboard).`;
  if (status === 401 || status === 403) return `Cloudinary refused access (${status})${m ? `: ${m}` : ""}. Check the API key and secret, and that the account is active.`;
  if (status === 420 || status === 429) return "Cloudinary rate or plan limit reached. Wait a while or check your plan usage.";
  return m ? `Cloudinary rejected the upload: ${m}` : `Cloudinary rejected the upload (HTTP ${status}).`;
}

/** Detect type from file contents, never from the filename or client-supplied MIME. */
export function sniff(b: Uint8Array): { ext: string; mime: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { ext: "webp", mime: "image/webp" };
  return null;
}
/** Only URLs our own storage can produce are accepted into the database. */
export const IMAGE_URL = /^(https:\/\/res\.cloudinary\.com\/[\w./%-]+|\/(?:uploads|products)\/[\w.-]+)$/;

export async function saveImage(file: File): Promise<string> {
  if (file.size === 0) throw new UploadError("Empty file.");
  if (file.size > MAX) throw new UploadError("Image must be 5 MB or smaller.");
  const buf = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(buf);
  if (!kind) throw new UploadError("Only JPG, PNG or WebP images are allowed.");
  const cloud = envClean(process.env.CLOUDINARY_CLOUD_NAME), key = envClean(process.env.CLOUDINARY_API_KEY), secret = envClean(process.env.CLOUDINARY_API_SECRET);
  if (cloud && key && secret) {
    const ts = Math.floor(Date.now() / 1000), folder = "kryohealth";
    const signature = createHash("sha1").update(`folder=${folder}&timestamp=${ts}${secret}`).digest("hex");
    const body = new FormData();
    body.set("file", new Blob([buf], { type: kind.mime }), `upload.${kind.ext}`);
    body.set("api_key", key); body.set("timestamp", String(ts)); body.set("folder", folder); body.set("signature", signature);
    let r: Response;
    try { r = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`, { method: "POST", body, signal: AbortSignal.timeout(30_000) }); }
    catch (e) { console.error("[cloudinary] network error", (e as Error).message); throw new UploadError("Could not reach Cloudinary (network error or timeout). Check the server's internet access and try again."); }
    const j = (await r.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
    if (!r.ok || !j.secure_url) { console.error("[cloudinary] rejected", r.status, j.error?.message); throw new UploadError(cloudinaryHint(r.status, j.error?.message)); }
    return j.secure_url;
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_UPLOADS !== "1")
    throw new UploadError("Image storage is not configured. Set the CLOUDINARY_* variables.");
  const name = `${randomBytes(12).toString("hex")}.${kind.ext}`, dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true }); await writeFile(path.join(dir, name), buf);
  return `/uploads/${name}`;
}
