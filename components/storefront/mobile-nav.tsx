import Link from "next/link";
import { Grid2X2, House, Search, ShoppingCart, UserRound } from "lucide-react";

const items = [
  ["Home", "/", House],
  ["Categories", "/shop", Grid2X2],
  ["Search", "/shop?focus=1", Search],
  ["Cart", "/cart", ShoppingCart],
  ["Account", "/account", UserRound],
] as const;

export function MobileNav() {
  return (
    <nav
      aria-label="Bottom"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(7,59,102,0.06)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map(([l, h, I]) => (
          <li key={l}>
            <Link
              href={h}
              className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-primary transition hover:text-secondary"
            >
              <I className="h-5 w-5" aria-hidden />
              {l}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
