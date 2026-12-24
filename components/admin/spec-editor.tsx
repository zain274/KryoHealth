"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
export function SpecEditor({ initial = [] }: { initial?: { name: string; value: string }[] }) {
  const [rows, setRows] = useState(initial.length ? initial.map((r, i) => ({ ...r, k: i })) : [{ name: "", value: "", k: 0 }]); const [n, setN] = useState(100);
  return (
    <div><p className="mb-1.5 text-sm font-medium">Specifications</p>
      <ul className="space-y-2">{rows.map((r) => (
        <li key={r.k} className="flex gap-2">
          <input name="specName" defaultValue={r.name} placeholder="Name (e.g. Size)" aria-label="Specification name" className="min-h-[44px] w-1/3 rounded-xl border border-line px-3 text-sm" />
          <input name="specValue" defaultValue={r.value} placeholder="Value" aria-label="Specification value" className="min-h-[44px] flex-1 rounded-xl border border-line px-3 text-sm" />
          <button type="button" onClick={() => setRows((x) => x.filter((y) => y.k !== r.k))} aria-label="Remove row" className="grid h-11 w-11 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button></li>))}</ul>
      <button type="button" onClick={() => { setRows((x) => [...x, { name: "", value: "", k: n }]); setN(n + 1); }} className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-secondary"><Plus className="h-4 w-4" />Add specification</button></div>
  );
}
