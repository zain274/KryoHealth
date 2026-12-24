import type { Totals } from "@/lib/services/pricing";
import { money } from "@/lib/utils";
export function OrderSummary({ t, children }: { t: Totals; children?: React.ReactNode }) {
  const row = (l: string, v: string, cls = "") => <div className={`flex justify-between ${cls}`}><dt>{l}</dt><dd>{v}</dd></div>;
  return (
    <div className="card space-y-3 p-5"><h2 className="text-lg">Order Summary</h2>{children}
      <dl className="space-y-2 text-sm">{row("Subtotal", money(t.subtotal))}{t.discount > 0 && row("Discount", `− ${money(t.discount)}`, "text-accent")}
        {row("Shipping", t.shipping ? money(t.shipping) : "Free")}{row("Tax", money(t.tax))}
        {row("Grand Total", money(t.grandTotal), "border-t border-line pt-3 text-lg font-bold text-primary")}</dl>
      {t.freeShippingGap != null && t.freeShippingGap > 0 && <p className="text-xs text-secondary">Add {money(t.freeShippingGap)} more for free shipping.</p>}</div>
  );
}
