import { Toaster } from "sonner";
import { Header } from "@/components/storefront/header";
import { Footer } from "@/components/storefront/footer";
import { MobileNav } from "@/components/storefront/mobile-nav";
export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (<><a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
    <Header /><div id="main">{children}</div><Footer /><MobileNav /><Toaster position="top-center" richColors /></>);
}
