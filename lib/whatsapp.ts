export function normalizePkPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) return "92" + digits.slice(1);
  if (digits.length === 10 && digits.startsWith("3")) return "92" + digits;
  return digits;
}

export type WhatsAppOrderPayload = {
  orderNumber: string;
  firstName: string;
  phone: string;
  grandTotal: number;
};

/**
 * Sends a direct WhatsApp interactive message (Yes / No) to the customer via Meta WhatsApp Cloud API.
 * Safe no-op if WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID are not configured.
 */
export async function sendOrderConfirmWhatsApp(order: WhatsAppOrderPayload): Promise<boolean> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const to = normalizePkPhone(order.phone);

  if (!token || !phoneNumberId || !to) {
    return false;
  }

  const bodyText =
    `Assalam-o-Alaikum ${order.firstName},\n\n` +
    `Thank you for ordering from KryoHealth!\n` +
    `Order #: ${order.orderNumber}\n` +
    `Total: Rs. ${Number(order.grandTotal).toLocaleString()}\n\n` +
    `Please confirm your order: *YES* or *NO*?`;

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "interactive",
        interactive: {
          type: "button",
          body: { text: bodyText },
          action: {
            buttons: [
              { type: "reply", reply: { id: `CONFIRM_${order.orderNumber}`, title: "Yes, Confirm" } },
              { type: "reply", reply: { id: `CANCEL_${order.orderNumber}`, title: "No, Cancel" } },
            ],
          },
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[whatsapp] send failed:", res.status, errText);
      return false;
    }
    return true;
  } catch (e) {
    console.error("[whatsapp] network error:", (e as Error).message);
    return false;
  }
}

/** Direct wa.me fallback link for instant customer confirmation on the Order Confirmation page. */
export function buildWhatsAppConfirmLink(
  orderNumber: string,
  grandTotal: number,
  answer: "YES" | "NO",
  storePhone?: string | null
) {
  const target = normalizePkPhone(storePhone || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923001234567");
  const msg =
    answer === "YES"
      ? `Hello KryoHealth, I CONFIRM my order #${orderNumber} (Total: Rs. ${Number(grandTotal).toLocaleString()}). [YES]`
      : `Hello KryoHealth, I want to CANCEL my order #${orderNumber}. [NO]`;
  return `https://wa.me/${target}?text=${encodeURIComponent(msg)}`;
}
