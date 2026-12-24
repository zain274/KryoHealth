import { Star } from "lucide-react";
export function Stars({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-ink/70" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      <span className="flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`h-3.5 w-3.5 ${i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-line"}`} aria-hidden />)}</span>
      {count != null && <span>{value ? value.toFixed(1) : "New"}{count ? ` (${count})` : ""}</span>}
    </span>
  );
}
