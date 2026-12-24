import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getAppOrigin } from "@/lib/auth/oauth";
import { safeNext } from "@/lib/auth/redirect";

export async function GET(req: NextRequest) {
  const clientId = process.env.FACEBOOK_CLIENT_ID?.trim();
  const origin = getAppOrigin(req.url);
  if (!clientId) {
    return NextResponse.redirect(`${origin}/login?oauthError=${encodeURIComponent("Facebook login is not configured yet.")}`);
  }

  const state = randomBytes(16).toString("hex");
  const next = safeNext(new URL(req.url).searchParams.get("next") ?? undefined) ?? "/account";

  cookies().set("kh_oauth_state", JSON.stringify({ state, next }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}/api/auth/facebook/callback`,
    response_type: "code",
    scope: "email,public_profile",
    state,
  });

  return NextResponse.redirect(`https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`);
}
