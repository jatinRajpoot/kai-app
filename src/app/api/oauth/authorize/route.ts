import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const redirectUri = searchParams.get("redirect_uri");
  const state = searchParams.get("state");
  const clientId = searchParams.get("client_id");

  // Validate request parameters
  if (!redirectUri) {
    return NextResponse.json({ error: "Missing redirect_uri parameter" }, { status: 400 });
  }

  // Derive public base URL correctly behind reverse proxies (Cloud Run / Vercel / Nginx)
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "kai-app-42733239266.asia-south2.run.app";
  const proto = request.headers.get("x-forwarded-proto") || "https";
  const publicBaseUrl = `${proto}://${host}`.replace(/^(http|https):\/\/0\.0\.0\.0(:\d+)?/, "https://kai-app-42733239266.asia-south2.run.app");

  // Check user authentication status via Clerk
  const session = await auth();
  const userId = session?.userId;

  if (!userId) {
    // Construct clean public sign-in redirect URL
    const fullCurrentUrl = `${publicBaseUrl}${request.nextUrl.pathname}${request.nextUrl.search}`;
    const signInUrl = `${publicBaseUrl}/sign-in?redirect_url=${encodeURIComponent(fullCurrentUrl)}`;
    return NextResponse.redirect(signInUrl);
  }

  // Generate temporary auth code containing encoded userId and timestamp
  const payload = JSON.stringify({ userId, ts: Date.now(), clientId });
  const code = Buffer.from(payload).toString("base64url");

  // Redirect back to ChatGPT callback URL with code & state
  const callbackUrl = new URL(redirectUri);
  callbackUrl.searchParams.set("code", code);
  if (state) callbackUrl.searchParams.set("state", state);

  return NextResponse.redirect(callbackUrl.toString());
}
