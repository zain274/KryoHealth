"use client";
import { useRef, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
type Row = { name: string; state: "wait" | "busy" | "ok" | "err"; msg?: string };
export function BulkImages() {
  const [rows, setRows] = useState<Row[]>([]); const [replace, setReplace] = useState(true); const [busy, setBusy] = useState(false); const input = useRef<HTMLInputElement>(null);
  async function run(files: FileList | null) {
    if (!files?.length) return; setBusy(true); const list = Array.from(files).slice(0, 200); setRows(list.map((f) => ({ name: f.name, state: "wait" })));
    for (const [i, f] of list.entries()) {
      setRows((r) => r.map((x, j) => (j === i ? { ...x, state: "busy" } : x)));
      const body = new FormData(); body.set("file", f); body.set("replace", replace ? "1" : "0");
      const res = await fetch("/api/admin/products/images", { method: "POST", body }); const j = await res.json().catch(() => ({}));
      setRows((r) => r.map((x, k) => (k === i ? { ...x, state: res.ok ? "ok" : "err", msg: res.ok ? j.name : j.error ?? "Failed" } : x)));
    }
    setBusy(false); if (input.current) input.current.value = "";
  }
  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-5"><p className="text-sm">Name each photo after the product SKU: <code>CET-GSC-250.jpg</code> becomes the main image; <code>CET-GSC-250__2.jpg</code>, <code>__3</code>… become gallery images. JPG, PNG or WebP, up to 5 MB each, 200 files at a time.</p>
        <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} className="h-5 w-5 accent-[#078F91]" />A main-image file replaces the product&apos;s current images</label>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(e) => run(e.target.files)} aria-label="Choose product photos" className="block text-sm" /></div>
      {rows.length > 0 && <ul className="card divide-y divide-line text-sm">{rows.map((r, i) => (
        <li key={i} className="flex items-center gap-3 px-4 py-2.5">{r.state === "ok" ? <CheckCircle2 className="h-5 w-5 text-accent" aria-hidden /> : r.state === "err" ? <XCircle className="h-5 w-5 text-red-600" aria-hidden /> : r.state === "busy" ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <span className="h-5 w-5" />}
          <span className="flex-1 truncate">{r.name}</span><span className={r.state === "err" ? "text-red-600" : "text-ink/60"}>{r.msg}</span></li>))}</ul>}
    </div>
  );
}
