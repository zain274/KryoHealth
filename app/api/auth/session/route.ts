import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  const u = await getCurrentUser();
  return NextResponse.json({ user: u && { id: u.id, name: u.name, email: u.email, roleKey: u.roleKey } }, { headers: { "Cache-Control": "no-store" } });
}
