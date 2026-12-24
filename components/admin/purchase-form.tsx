"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
const c = "min-h-[44px] rounded-xl border border-line bg-white px-2 text-sm";
export function PurchaseRows({ skus }: { skus: { sku: string; name: string }[] }) {
  const [rows, setRows] = useState([0]); const [n, setN] = useState(1);
  return (
    <div><datalist id="skus">{skus.map((s) => <option key={s.sku} value={s.sku}>{s.name}</option>)}</datalist>
      <ul className="space-y-2">{rows.map((k) => (
        <li key={k} className="flex flex-wrap items-center gap-2"><input name="sku" list="skus" required placeholder="SKU" aria-label="SKU" className={`${c} w-40`} /><input name="qty" type="number" min="1" step="1" required placeholder="Qty" aria-label="Quantity" className={`${c} w-24`} />
          <input name="cost" type="number" min="0" step="0.01" required placeholder="Unit cost" aria-label="Unit cost" className={`${c} w-28`} /><input name="batch" placeholder="Batch" aria-label="Batch" className={`${c} w-28`} /><input name="expiry" type="date" aria-label="Expiry" className={`${c} w-36`} />
          {rows.length > 1 && <button type="button" onClick={() => setRows((x) => x.filter((y) => y !== k))} aria-label="Remove row" className="grid h-11 w-11 place-items-center text-red-600"><Trash2 className="h-4 w-4" /></button>}</li>))}</ul>
      <button type="button" onClick={() => { setRows((x) => [...x, n]); setN(n + 1); }} className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-secondary"><Plus className="h-4 w-4" />Add item</button></div>
  );
}
