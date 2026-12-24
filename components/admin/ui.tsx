import Link from "next/link";
import { cn } from "@/lib/utils";
export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl">{title}</h1>{sub && <p className="text-sm text-ink/70">{sub}</p>}</div><div className="flex flex-wrap gap-2">{children}</div></div>;
}
export function Banner({ msg, kind }: { msg?: string; kind?: string }) {
  if (!msg) return null;
  return <p role={kind === "err" ? "alert" : "status"} className={cn("mb-4 rounded-xl border p-3 text-sm", kind === "err" ? "border-red-200 bg-red-50 text-red-700" : "border-accent/30 bg-accent/10 text-primary")}>{msg}</p>;
}
export const th = "px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-ink/60";
export const td = "px-3 py-3 align-middle";
export const Table = ({ children }: { children: React.ReactNode }) => <div className="card overflow-x-auto"><table className="w-full min-w-[640px] text-sm">{children}</table></div>;
export const Pill = ({ children, tone = "gray" }: { children: React.ReactNode; tone?: "gray" | "green" | "amber" | "red" }) => (
  <span className={cn("inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold", { gray: "bg-surface text-ink/70", green: "bg-accent/15 text-accent", amber: "bg-amber-100 text-amber-800", red: "bg-red-100 text-red-700" }[tone])}>{children}</span>);
export function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  if (pages <= 1) return null;
  return <nav aria-label="Pagination" className="mt-4 flex flex-wrap justify-center gap-2">{Array.from({ length: pages }, (_, i) => i + 1).slice(Math.max(0, page - 4), page + 3).map((n) => (
    <Link key={n} href={href(n)} aria-current={n === page ? "page" : undefined} className={cn("grid h-11 min-w-11 place-items-center rounded-lg border px-3 text-sm", n === page ? "border-secondary bg-secondary text-white" : "border-line bg-white")}>{n}</Link>))}</nav>;
}
export const tone = (s: string) => (s === "DELIVERED" ? "green" : ["CANCELLED", "REFUNDED"].includes(s) ? "red" : s === "PENDING" ? "amber" : "gray") as "green" | "red" | "amber" | "gray";
