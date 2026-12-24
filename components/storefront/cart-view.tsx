"use client";
import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2, Minus, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { applyCoupon, removeCoupon, removeFromCart, updateCartQty } from "@/app/actions/store";
import { money } from "@/lib/utils";

export type CartLine = { productId: string; slug: string; name: string; image: string | null; price: number; qty: number; stock: number };
export function CartLines({ lines }: { lines: CartLine[] }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) => start(async () => { const r = await fn(); if (!r.ok && r.message) toast.error(r.message); });
  return (
    <ul className="divide-y divide-line" aria-busy={pending}>
      {lines.map((l) => (
        <li key={l.productId} className="flex gap-3 py-4">
          <Link href={`/product/${l.slug}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">{l.image && <Image src={l.image} alt={l.name} fill sizes="80px" className="object-contain p-1" />}</Link>
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0"><Link href={`/product/${l.slug}`} className="line-clamp-2 text-sm font-semibold text-primary">{l.name}</Link><p className="text-sm text-ink/70">{money(l.price)}</p></div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-line" role="group" aria-label={`Quantity of ${l.name}`}>
                <button disabled={pending} onClick={() => run(() => updateCartQty(l.productId, l.qty - 1))} aria-label="Decrease" className="grid h-11 w-11 place-items-center"><Minus className="h-4 w-4" /></button>
                <span className="w-8 text-center text-sm font-semibold">{l.qty}</span>
                <button disabled={pending || l.qty >= l.stock} onClick={() => run(() => updateCartQty(l.productId, l.qty + 1))} aria-label="Increase" className="grid h-11 w-11 place-items-center disabled:opacity-40"><Plus className="h-4 w-4" /></button></div>
              <p className="w-24 text-right text-sm font-bold">{money(l.price * l.qty)}</p>
              <button disabled={pending} onClick={() => run(() => removeFromCart(l.productId))} aria-label={`Remove ${l.name}`} className="grid h-11 w-11 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button></div>
          </div>
        </li>))}
    </ul>
  );
}

export function CouponBox({ applied, error }: { applied: string | null; error: string | null }) {
  const [code, setCode] = useState(""); const [pending, start] = useTransition();
  if (applied) return (
    <div className="flex items-center justify-between rounded-xl bg-accent/10 px-3 py-2 text-sm"><span>Coupon <strong>{applied}</strong> applied</span>
      <button disabled={pending} onClick={() => start(async () => { await removeCoupon(); })} aria-label="Remove coupon" className="grid h-11 w-11 place-items-center"><X className="h-4 w-4" /></button></div>);
  return (
    <div><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!code.trim()) return; start(async () => { const r = await applyCoupon(code); r.ok ? (toast.success(r.message!), setCode("")) : toast.error(r.message!); }); }}>
      <label htmlFor="coupon" className="sr-only">Coupon code</label>
      <input id="coupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Coupon code" className="min-h-[44px] flex-1 rounded-xl border border-line px-3 text-sm uppercase" />
      <button disabled={pending} className="btn-primary !px-4">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}</button></form>
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}</div>);
}
