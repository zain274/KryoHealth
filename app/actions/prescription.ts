"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { RX_MAX, sniffDoc } from "@/lib/prescription-file";
import type { FormState } from "@/lib/auth/types";

export async function uploadPrescription(_: FormState, f: FormData): Promise<FormState> {
  const u = await getCurrentUser(); if (!u) return { error: "Please log in." };
  if (!rateLimit(`rx:${u.id}`, 5, 3600_000).ok) return { error: "Too many uploads. Try again later." };
  const file = f.get("file"); if (!(file instanceof File) || !file.size) return { error: "Choose a file." };
  if (file.size > RX_MAX) return { error: "File must be 4 MB or smaller." };
  const buf = new Uint8Array(await file.arrayBuffer()); const kind = sniffDoc(buf);
  if (!kind) return { error: "Only JPG, PNG, WebP or PDF files are accepted." };
  if ((await prisma.prescription.count({ where: { userId: u.id, status: "PENDING" } })) >= 5) return { error: "You already have 5 prescriptions awaiting review." };
  const rx = await prisma.prescription.create({ data: { userId: u.id, fileKey: `prescription.${kind.ext}`, fileType: kind.mime, notes: String(f.get("notes") ?? "").trim().slice(0, 500) || null, file: { create: { data: Buffer.from(buf) } } } });
  await audit({ userId: u.id, action: "prescription.upload", entity: "Prescription", entityId: rx.id }); revalidatePath("/account/prescriptions");
  return { success: "Uploaded. A pharmacist will review it shortly." };
}
