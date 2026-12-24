import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifySession } from "@/lib/auth/token";

// Coarse gate only (cookie signature + role presence). Real authorization runs server-side in pages/actions/APIs.
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const s = await verifySession(req.cookies.get(COOKIE)?.value);
  const isAdminArea = pathname.startsWith("/admin");
  if (isAdminArea) {
    if (pathname === "/admin/login") return NextResponse.next();
    if (!s?.role) {
      const url = new URL("/admin/login", req.url);
      url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
  } else if (!s) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = { matcher: ["/admin/:path*", "/account/:path*", "/checkout", "/wishlist"] };
