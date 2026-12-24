import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAppOrigin, loginOrCreateOAuthUser } from "@/lib/auth/oauth";

export async function GET(req: NextRequest) {
  const origin = getAppOrigin(req.url);
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const rawCookie = cookies().get("kh_oauth_state")?.value;
  cookies().delete("kh_oauth_state");

  let saved: { state?: string; next?: string } = {};
  try { saved = rawCookie ? JSON.parse(rawCookie) : {}; } catch {}

  if (!code || !state || state !== saved.state) {
    return NextResponse.redirect(`${origin}/login?oauthError=${encodeURIComponent("Facebook authentication failed. Please try again.")}`);
  }

  try {
    const tokenParams = new URLSearchParams({
      client_id: process.env.FACEBOOK_CLIENT_ID ?? "",
      client_secret: process.env.FACEBOOK_CLIENT_SECRET ?? "",
      redirect_uri: `${origin}/api/auth/facebook/callback`,
      code,
    });
    const tokenRes = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?${tokenParams.toString()}`);
    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      throw new Error("Could not verify Facebook token.");
    }

    const userRes = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(tokenJson.access_token)}`
    );
    const profile = await userRes.json();
    if (!profile?.email) {
      throw new Error("Facebook account did not share an email address.");
    }

    await loginOrCreateOAuthUser({ email: profile.email, name: profile.name || "Customer" });
    return NextResponse.redirect(`${origin}${saved.next || "/account"}`);
  } catch (e) {
    return NextResponse.redirect(`${origin}/login?oauthError=${encodeURIComponent((e as Error).message || "Facebook sign-in failed.")}`);
  }
}
