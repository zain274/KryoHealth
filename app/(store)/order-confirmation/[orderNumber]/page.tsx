import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, MessageCircle, XCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/services/settings";
import { buildWhatsAppConfirmLink } from "@/lib/whatsapp";
import { money } from "@/lib/utils";
export const metadata = { title: "Order confirmed", robots: { index: false } };

export default async function Confirmation({ params }: { params: { orderNumber: string } }) {
  const u = await requireUser(`/order-confirmation/${params.orderNumber}`);
  const o = await prisma.order.findFirst({ where: { orderNumber: params.orderNumber, userId: u.id }, include: { items: true, payments: true } });
  if (!o) notFound();
  const s = await getSettings(), pay = o.payments[0];
  const yesUrl = buildWhatsAppConfirmLink(o.orderNumber, Number(o.grandTotal), "YES", s["contact.phone"]);
  const noUrl = buildWhatsAppConfirmLink(o.orderNumber, Number(o.grandTotal), "NO", s["contact.phone"]);

  return (
    <main className="container max-w-2xl py-10">
      <div className="card p-6 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-accent" aria-hidden />
        <h1 className="mt-3 text-2xl">Thank you, {o.firstName}!</h1>
        <p className="mt-1 text-sm text-ink/70">
          Order <strong className="text-primary">{o.orderNumber}</strong> has been placed. A confirmation was sent to {o.email}.
        </p>
      </div>

      {/* Direct WhatsApp Yes/No Confirmation */}
      <div className="card mt-4 border-accent/40 bg-[#F0FBF7] p-5 text-center">
        <p className="text-sm font-bold text-primary">Confirm your order on WhatsApp</p>
        <p className="mt-1 text-xs text-ink/70">
          We also sent a WhatsApp confirmation message to <strong>{o.phone}</strong>. Tap below to confirm or cancel directly:
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <a
            href={yesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn bg-[#25D366] text-white shadow-sm hover:bg-[#1EBE5D]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Yes, Confirm Order
          </a>
          <a
            href={noUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn border border-red-200 bg-white text-red-600 hover:bg-red-50"
          >
            <XCircle className="h-4 w-4" aria-hidden />
            No, Cancel Order
          </a>
        </div>
      </div>

      <div className="card mt-4 space-y-3 p-5 text-sm">
        <ul className="divide-y divide-line">
          {o.items.map((i) => (
            <li key={i.id} className="flex justify-between py-2">
              <span>{i.name} × {i.quantity}</span>
              <span>{money(Number(i.lineTotal))}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-line pt-3 text-lg font-bold text-primary">
          <span>Total</span>
          <span>{money(Number(o.grandTotal))}</span>
        </p>
        <p>Payment: {pay?.method.replace("_", " ").toLowerCase()} ({pay?.status.toLowerCase()})</p>
        {pay?.method === "BANK_TRANSFER" && (
          <p className="rounded-xl bg-surface p-3">{s["payment.bankDetails"] ?? "Our team will contact you with bank transfer details."}</p>
        )}
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link href="/account/orders" className="btn-primary">My Orders</Link>
        <Link href="/track-order" className="btn-outline">Track Order</Link>
      </div>
    </main>
  );
}
