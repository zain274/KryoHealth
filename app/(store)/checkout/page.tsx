import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { peekCart } from "@/lib/services/cart";
import { computeTotals, linesFromCart } from "@/lib/services/pricing";
import { prisma } from "@/lib/prisma";
import { CheckoutForm } from "@/components/storefront/checkout-form";
import { OrderSummary } from "@/components/storefront/order-summary";
import { money } from "@/lib/utils";
export const metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function Checkout() {
  const u = await requireUser("/checkout");
  const cart = await peekCart();
  if (!cart?.items.length) redirect("/cart");
  const lines = linesFromCart(cart);
  const [t, addr, rx] = await Promise.all([computeTotals(lines, cart.couponCode, u.id), prisma.address.findFirst({ where: { userId: u.id }, orderBy: { isDefault: "desc" } }),
    lines.some((l) => l.rx) ? prisma.prescription.findFirst({ where: { userId: u.id, status: "APPROVED" } }) : Promise.resolve(true)]);
  const [first, ...rest] = u.name.split(" ");
  const d = { firstName: addr?.firstName ?? first, lastName: addr?.lastName ?? rest.join(" "), email: u.email, phone: addr?.phone ?? u.phone ?? "", addressLine: addr?.line1 ?? "", city: addr?.city ?? "", province: addr?.province ?? "", postalCode: addr?.postalCode ?? "" };
  const problem = lines.find((l) => l.quantity > l.stock || !l.active);
  const blocked = !rx ? "Your cart has prescription-only items and you don't have an approved prescription yet." : problem ? `${problem.name} is no longer available in the requested quantity. Please update your cart.` : undefined;
  return (
    <main className="container py-6"><h1 className="mb-5 text-2xl">Checkout</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <CheckoutForm d={d} blocked={blocked} />
        <OrderSummary t={t}><ul className="divide-y divide-line text-sm">{t.lines.map((l) => <li key={l.productId} className="flex justify-between gap-3 py-2"><span>{l.name} × {l.quantity}</span><span>{money(l.unitPrice * l.quantity)}</span></li>)}</ul></OrderSummary></div></main>
  );
}
