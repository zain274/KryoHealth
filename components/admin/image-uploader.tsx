"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { toast } from "sonner";

export function ImageUploader({ name, label, initial = [], max = 1 }: { name: string; label: string; initial?: string[]; max?: number }) {
  const [urls, setUrls] = useState<string[]>(initial); const [busy, setBusy] = useState(false); const input = useRef<HTMLInputElement>(null);
  async function onFiles(files: FileList | null) {
    if (!files?.length) return; setBusy(true);
    try {
      for (const file of Array.from(files).slice(0, max - urls.length)) {
        const body = new FormData(); body.set("file", file);
        const r = await fetch("/api/admin/upload", { method: "POST", body }); const j = await r.json().catch(() => ({}));
        if (!r.ok) { toast.error(j.error ?? "Upload failed"); break; }
        setUrls((u) => [...u, j.url]);
      }
    } finally { setBusy(false); if (input.current) input.current.value = ""; }
  }
  return (
    <div><p className="mb-1.5 text-sm font-medium">{label}</p>
      {urls.map((u) => <input key={u} type="hidden" name={name} value={u} />)}
      <ul className="flex flex-wrap gap-3">
        {urls.map((u, i) => (
          <li key={u} className="relative h-24 w-24 overflow-hidden rounded-xl border border-line bg-surface">
            <Image src={u} alt={`${label} ${i + 1}`} fill sizes="96px" className="object-contain p-1" />
            {max > 1 && i === 0 && <span className="absolute left-1 top-1 rounded bg-accent px-1 text-[10px] font-bold text-white" title="Primary image"><Star className="inline h-3 w-3" aria-hidden /></span>}
            <button type="button" onClick={() => setUrls((x) => x.filter((y) => y !== u))} aria-label="Remove image" className="absolute right-0.5 top-0.5 grid h-7 w-7 place-items-center rounded-full bg-white/90 shadow"><X className="h-4 w-4" /></button>
          </li>))}
        {urls.length < max && (
          <li><button type="button" disabled={busy} onClick={() => input.current?.click()} className="grid h-24 w-24 place-items-center rounded-xl border-2 border-dashed border-line text-xs text-ink/60 hover:border-secondary">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <span className="flex flex-col items-center gap-1"><ImagePlus className="h-5 w-5" aria-hidden />Upload</span>}</button></li>)}
      </ul>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} className="sr-only" onChange={(e) => onFiles(e.target.files)} aria-label={`Choose ${label}`} />
      <p className="mt-1 text-xs text-ink/60">JPG, PNG or WebP, up to 5 MB{max > 1 ? `. Up to ${max} images; the first is the main image.` : "."}</p>
    </div>
  );
}
