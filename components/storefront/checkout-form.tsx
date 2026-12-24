"use client";
import { useFormState, useFormStatus } from "react-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { placeOrderAction } from "@/app/actions/store";

function Btn({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button disabled={pending || disabled} className="btn-primary w-full">{pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{pending ? "Placing order…" : "Place Order"}</button>;
}
export function CheckoutForm({ d, blocked }: { d: Record<string, string>; blocked?: string }) {
  const [s, action] = useFormState(placeOrderAction, {});
  const f = (name: string, label: string, o: { type?: string; ac?: string; span?: boolean; req?: boolean } = {}) => {
    const err = s.fieldErrors?.[name]?.[0];
    return (
      <div className={o.span ? "sm:col-span-2" : ""}><label htmlFor={name} className="mb-1 block text-sm font-medium">{label}{o.req !== false && " *"}</label>
        <input id={name} name={name} type={o.type ?? "text"} autoComplete={o.ac} defaultValue={d[name]} aria-invalid={!!err} className="min-h-[44px] w-full rounded-xl border border-line px-3 text-sm focus:border-secondary focus:outline-none aria-[invalid=true]:border-red-500" />
        {err && <p className="mt-1 text-xs text-red-600">{err}</p>}</div>);
  };
  return (
    <form action={action} className="space-y-6" noValidate>
      {(s.error || blocked) && <p role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{s.error ?? blocked}</p>}
      <section className="card p-5"><h2 className="mb-4 text-lg">Billing Details</h2>
        <div className="grid gap-4 sm:grid-cols-2">{f("firstName", "First Name", { ac: "given-name" })}{f("lastName", "Last Name", { ac: "family-name" })}{f("email", "Email", { type: "email", ac: "email" })}{f("phone", "Phone", { type: "tel", ac: "tel" })}
          {f("addressLine", "Complete Address", { span: true, ac: "street-address" })}{f("city", "City", { ac: "address-level2" })}{f("province", "Province", { ac: "address-level1" })}{f("postalCode", "Postal Code", { req: false, ac: "postal-code" })}
          <div className="sm:col-span-2"><label htmlFor="notes" className="mb-1 block text-sm font-medium">Additional Notes</label><textarea id="notes" name="notes" rows={3} maxLength={500} className="w-full rounded-xl border border-line p-3 text-sm" /></div></div></section>
      <fieldset className="card p-5"><legend className="px-1 text-lg font-bold text-primary">Payment Method</legend>
        {[["COD", "Cash on Delivery"], ["BANK_TRANSFER", "Bank Transfer (we'll send details after you order)"], ["ONLINE", "Online Payment"]].map(([v, l], i) => (
          <label key={v} className="flex min-h-[44px] items-center gap-3 text-sm"><input type="radio" name="paymentMethod" value={v} defaultChecked={i === 0} className="h-5 w-5 accent-[#078F91]" />{l}</label>))}
        {s.fieldErrors?.paymentMethod && <p className="text-xs text-red-600">Choose a payment method</p>}</fieldset>
      <Btn disabled={!!blocked} />
    </form>
  );
}
