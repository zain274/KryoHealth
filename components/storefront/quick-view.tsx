"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, X } from "lucide-react";
import { money } from "@/lib/utils";
import { AddToCartButton } from "./product-buttons";

type Q = { id: string; slug: string; name: string; brand: string | null; price: number; regular: number; image: string | null; stock: number; summary: string | null; rx: boolean };
export function QuickView({ slug }: { slug: string }) {
  const ref = useRef<HTMLDialogElement>(null); const [d, setD] = useState<Q | null>(null); const [err, setErr] = useState(false);
  async function open() {
    ref.current?.showModal(); setErr(false);
    try { const r = await fetch(`/api/products/${slug}`); if (!r.ok) throw 0; setD(await r.json()); } catch { setErr(true); }
  }
  return (
    <>
      <button type="button" onClick={open} aria-label="Quick view" className="grid min-h-[44px] min-w-[44px] place-items-center rounded-xl border border-line text-primary hover:bg-surface"><Eye className="h-4 w-4" /></button>
      <dialog ref={ref} className="w-[min(92vw,640px)] rounded-2xl p-0 backdrop:bg-ink/50" onClick={(e) => e.target === ref.current && ref.current?.close()}>
        <div className="relative grid gap-5 p-5 sm:grid-cols-2">
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="absolute right-2 top-2 grid h-11 w-11 place-items-center"><X className="h-5 w-5" /></button>
          {err ? <p className="col-span-2 py-8 text-center text-sm">Couldn&apos;t load this product.</p> : !d ? <p className="col-span-2 py-8 text-center text-sm">Loading…</p> : (
            <>
              <div className="relative aspect-square rounded-xl bg-surface">{d.image && <Image src={d.image} alt={d.name} fill sizes="300px" className="object-contain p-4" />}</div>
              <div className="space-y-2">
                {d.brand && <p className="text-xs text-ink/60">{d.brand}</p>}
                <h2 className="text-lg">{d.name}</h2>
                <p className="text-xl font-bold text-secondary">{money(d.price)} {d.price < d.regular && <s className="text-sm font-normal text-ink/50">{money(d.regular)}</s>}</p>
                {d.summary && <p className="text-sm text-ink/70">{d.summary}</p>}
                <p className="text-sm font-medium">{d.stock > 0 ? <span className="text-accent">In stock</span> : <span className="text-red-600">Out of stock</span>}</p>
                <AddToCartButton productId={d.id} disabled={d.stock <= 0} />
                <Link href={`/product/${d.slug}`} className="block text-center text-sm font-semibold text-secondary">View full details</Link>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
