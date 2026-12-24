import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/** Meta WhatsApp Cloud API Webhook Verification */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge ?? "", { status: 200 });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

/** Receives customer YES / NO button or text replies and updates Order status */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (!message) return NextResponse.json({ ok: true });

    const replyId: string | undefined = message?.interactive?.button_reply?.id;
    const textBody: string | undefined = message?.text?.body?.trim().toUpperCase();

    let action: "CONFIRMED" | "CANCELLED" | null = null;
    let orderNumber: string | null = null;

    if (replyId?.startsWith("CONFIRM_")) {
      action = "CONFIRMED";
      orderNumber = replyId.replace("CONFIRM_", "");
    } else if (replyId?.startsWith("CANCEL_")) {
      action = "CANCELLED";
      orderNumber = replyId.replace("CANCEL_", "");
    } else if (textBody && (textBody === "YES" || textBody === "NO")) {
      const from = String(message.from || "").replace(/\D/g, "");
      const last10 = from.slice(-10);
      if (last10) {
        const latest = await prisma.order.findFirst({
          where: { phone: { endsWith: last10 }, status: "PENDING" },
          orderBy: { createdAt: "desc" },
        });
        if (latest) {
          orderNumber = latest.orderNumber;
          action = textBody === "YES" ? "CONFIRMED" : "CANCELLED";
        }
      }
    }

    if (action && orderNumber) {
      const existing = await prisma.order.findUnique({ where: { orderNumber } });
      if (existing && existing.status === "PENDING") {
        const history = Array.isArray(existing.statusHistory) ? existing.statusHistory : [];
        await prisma.order.update({
          where: { id: existing.id },
          data: {
            status: action,
            statusHistory: [...history, { status: action, at: new Date().toISOString(), by: "whatsapp_customer" }],
          },
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[whatsapp-webhook]", e);
    return NextResponse.json({ ok: true });
  }
}
