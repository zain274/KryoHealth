import Image from "next/image";
import Link from "next/link";
import { LogOut, Menu } from "lucide-react";
import { Toaster } from "sonner";
import { hasPermission, requireAdmin } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";
import { logoutAction } from "@/app/actions/auth";
import { AdminNav } from "@/components/admin/admin-nav";
export const metadata = { robots: { index: false, follow: false } };

const NAV: { href: string; label: string; perm?: Permission }[] = [
  { href: "/admin", label: "Dashboard" }, { href: "/admin/products", label: "Products", perm: "products.read" }, { href: "/admin/categories", label: "Categories", perm: "categories.manage" },
  { href: "/admin/brands", label: "Brands", perm: "brands.manage" }, { href: "/admin/inventory", label: "Inventory", perm: "inventory.manage" },
  { href: "/admin/orders", label: "Orders", perm: "orders.read" }, { href: "/admin/payments", label: "Payments", perm: "payments.manage" }, { href: "/admin/coupons", label: "Coupons", perm: "coupons.manage" },
  { href: "/admin/customers", label: "Customers", perm: "customers.read" }, { href: "/admin/banners", label: "Banners", perm: "banners.manage" }, { href: "/admin/pages", label: "Pages", perm: "pages.manage" }, { href: "/admin/blogs", label: "Blog", perm: "blogs.manage" },
  { href: "/admin/shipping", label: "Shipping", perm: "shipping.manage" }, { href: "/admin/taxes", label: "Taxes", perm: "taxes.manage" }, { href: "/admin/suppliers", label: "Suppliers", perm: "suppliers.manage" }, { href: "/admin/purchases", label: "Purchases", perm: "suppliers.manage" }, { href: "/admin/reports", label: "Reports", perm: "reports.read" }, { href: "/admin/settings", label: "Settings", perm: "settings.manage" }, { href: "/admin/prescriptions", label: "Prescriptions", perm: "prescriptions.verify" }, { href: "/admin/reviews", label: "Reviews", perm: "reviews.moderate" },
];
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin(); // server-side gate for every admin page
  const items = NAV.filter((n) => !n.perm || hasPermission(user, n.perm));
  const side = (
    <div className="flex h-full flex-col gap-4 p-4">
      <Image src="/logo/kryohealth-logo.png" alt="KryoHealth" width={72} height={72} className="h-auto w-16 rounded-xl bg-white p-1" />
      <AdminNav items={items} />
      <div className="mt-auto space-y-2 border-t border-white/15 pt-3 text-xs text-white/70"><p className="truncate font-semibold text-white">{user.name}</p><p>{user.roleKey}</p>
        <Link href="/" className="block py-2 hover:text-white">View storefront ↗</Link>
        <form action={logoutAction}><input type="hidden" name="to" value="admin" /><button className="flex min-h-[44px] items-center gap-2 text-white/90 hover:text-white"><LogOut className="h-4 w-4" aria-hidden />Log out</button></form></div>
    </div>);
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[240px_1fr] print:block print:bg-white">
      <aside className="hidden bg-primary lg:block print:hidden"><div className="sticky top-0 h-screen overflow-y-auto">{side}</div></aside>
      <details className="relative z-40 bg-primary lg:hidden print:hidden"><summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 px-4 text-white"><Menu className="h-6 w-6" aria-hidden /><span className="font-semibold">KryoHealth Admin</span></summary><div className="absolute inset-x-0 top-full bg-primary shadow-lift">{side}</div></details>
      <main className="min-w-0 p-4 sm:p-6 print:p-0">{children}</main>
      <Toaster position="top-center" richColors />
    </div>
  );
}
