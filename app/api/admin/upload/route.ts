import { NextResponse } from "next/server";
import { guardApi, hasPermission } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { saveImage, UploadError } from "@/lib/storage";
import { audit } from "@/lib/audit";
export const runtime = "nodejs";

export async function POST(req: Request) {
  const g = await guardApi(); if ("error" in g) return g.error;
  const allowed = (["products.create", "products.update", "categories.manage", "brands.manage"] as const).some((p) => hasPermission(g.user, p));
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!rateLimit(`upload:${g.user.id}`, 120, 3600_000).ok) return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  try { const url = await saveImage(file); await audit({ userId: g.user.id, action: "upload.image", entity: "Image", meta: { url } }); return NextResponse.json({ url }); }
  catch (e) { if (e instanceof UploadError) return NextResponse.json({ error: e.message }, { status: 400 }); console.error(e); return NextResponse.json({ error: "Upload failed." }, { status: 500 }); }
}
