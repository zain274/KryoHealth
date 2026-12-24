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
    return NextResponse.redirect(`${origin}/login?oauthError=${encodeURIComponent("Google authentication failed. Please try again.")}`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      throw new Error("Could not verify Google token.");
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    const profile = await userRes.json();
    if (!profile?.email) {
      throw new Error("Google account did not return an email address.");
    }

    await loginOrCreateOAuthUser({ email: profile.email, name: profile.name || profile.given_name || "Customer" });
    return NextResponse.redirect(`${origin}${saved.next || "/account"}`);
  } catch (e) {
    return NextResponse.redirect(`${origin}/login?oauthError=${encodeURIComponent((e as Error).message || "Google sign-in failed.")}`);
  }
}
