"use client";
import { useFormState, useFormStatus } from "react-dom";
import { Check } from "lucide-react";
import { trackOrderAction } from "@/app/actions/store";
import { money } from "@/lib/utils";
const FLOW = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];
const label = (s: string) => s.replace(/_/g, " ").toLowerCase().replace(/^\w|\s\w/g, (c) => c.toUpperCase());
function Btn() { const { pending } = useFormStatus(); return <button disabled={pending} className="btn-primary w-full">{pending ? "Searching…" : "Track Order"}</button>; }
export function TrackForm() {
  const [s, action] = useFormState(trackOrderAction, {});
  const o = s.order, idx = o ? FLOW.indexOf(o.status) : -1, done = o ? new Set(o.history.map((h) => h.status)) : new Set<string>();
  return (
    <div className="space-y-5">
      <form action={action} className="card space-y-4 p-5">
        <div><label htmlFor="orderNumber" className="mb-1 block text-sm font-medium">Order number</label><input id="orderNumber" name="orderNumber" placeholder="KH-261215-ABC123" className="min-h-[44px] w-full rounded-xl border border-line px-3 text-sm uppercase" /></div>
        <div><label htmlFor="contact" className="mb-1 block text-sm font-medium">Email or phone used on the order</label><input id="contact" name="contact" className="min-h-[44px] w-full rounded-xl border border-line px-3 text-sm" /></div>
        {(s.error || s.fieldErrors) && <p role="alert" className="text-sm text-red-600">{s.error ?? "Enter both your order number and contact details."}</p>}<Btn /></form>
      {o && <div className="card p-5"><p className="text-sm">Order <strong>{o.number}</strong> · {money(o.total)} · {new Date(o.placed).toLocaleDateString("en-GB")}</p>
        {["CANCELLED", "REFUNDED"].includes(o.status) ? <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">This order is {label(o.status)}.</p> : (
          <ol className="mt-4 space-y-3">{FLOW.map((st, i) => { const on = i <= idx || done.has(st); return (
            <li key={st} className="flex items-center gap-3 text-sm"><span className={`grid h-7 w-7 place-items-center rounded-full ${on ? "bg-accent text-white" : "bg-line text-ink/40"}`}>{on ? <Check className="h-4 w-4" /> : i + 1}</span><span className={i === idx ? "font-bold text-primary" : on ? "" : "text-ink/50"}>{label(st)}{i === idx && " (current)"}</span></li>); })}</ol>)}</div>}
    </div>
  );
}
