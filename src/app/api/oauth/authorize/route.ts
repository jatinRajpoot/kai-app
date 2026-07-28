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

  // Check user authentication status via Clerk
  const session = await auth();
  const userId = session?.userId;

  if (!userId) {
    // Redirect unauthenticated user to sign in page
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("redirect_url", request.url);
    return NextResponse.redirect(signInUrl);
  }

  // Generate temporary auth code containing encoded userId and timestamp
  const payload = JSON.stringify({ userId, ts: Date.now(), clientId });
  const code = Buffer.from(payload).toString("base64url");

  // Redirect back to ChatGPT callback URL with code & state
  const callbackUrl = new URL(redirectUri);
  callbackUrl.searchParams.set("code", code);
  if (state) callbackUrl.searchParams.set("state", state);

  return NextResponse.redirect(callbackUrl);
}
