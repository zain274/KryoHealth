import Link from "next/link";
import { Bell, FileText, Heart, LayoutDashboard, LogOut, MapPin, Package, Star, UserRound } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";

const nav = [
  ["Dashboard", "/account", LayoutDashboard],
  ["My Orders", "/account/orders", Package],
  ["Wishlist", "/wishlist", Heart],
  ["Prescriptions", "/account/prescriptions", FileText],
  ["Addresses", "/account/addresses", MapPin],
  ["Account Details", "/account/details", UserRound],
  ["Reviews", "/account/reviews", Star],
  ["Notifications", "/account/notifications", Bell],
] as const;

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser("/account");
  return (
    <div className="container grid gap-6 py-6 md:grid-cols-[230px_1fr]">
      <aside className="min-w-0">
        <nav aria-label="Account" className="card flex gap-1 overflow-x-auto p-2 md:flex-col">
          {nav.map(([l, h, I]) => (
            <Link key={h} href={h} className="flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-medium text-primary hover:bg-surface">
              <I className="h-4 w-4 shrink-0" aria-hidden />
              {l}
            </Link>
          ))}
          <form action={logoutAction} className="shrink-0">
            <button className="flex min-h-[44px] w-full items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-medium text-red-600 hover:bg-red-50">
              <LogOut className="h-4 w-4 shrink-0" aria-hidden />
              Logout
            </button>
          </form>
        </nav>
      </aside>
      <section className="min-w-0">
        <p className="sr-only">Signed in as {u.email}</p>
        {children}
      </section>
    </div>
  );
}
