"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
export function AdminNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return <nav aria-label="Admin" className="flex flex-col gap-1">{items.map((i) => {
    const on = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
    return <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={cn("flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium", on ? "bg-white text-primary" : "text-white/80 hover:bg-white/10 hover:text-white")}>{i.label}</Link>; })}</nav>;
}
