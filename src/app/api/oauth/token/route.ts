import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    let code: string | null = null;
    let clientId: string | null = null;
    let clientSecret: string | null = null;

    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await request.formData();
      code = formData.get("code") as string;
      clientId = formData.get("client_id") as string;
      clientSecret = formData.get("client_secret") as string;
    } else {
      const body = await request.json();
      code = body.code;
      clientId = body.client_id;
      clientSecret = body.client_secret;
    }

    if (!code) {
      return NextResponse.json({ error: "Missing authorization code" }, { status: 400 });
    }

    // Decode authorization code
    let decodedPayload: { userId: string; ts: number };
    try {
      const jsonStr = Buffer.from(code, "base64url").toString("utf-8");
      decodedPayload = JSON.parse(jsonStr);
    } catch {
      return NextResponse.json({ error: "Invalid authorization code" }, { status: 400 });
    }

    const { userId } = decodedPayload;

    // Issue access token (Bearer token encoded with userId)
    const tokenData = JSON.stringify({ sub: userId, clerk_id: userId, iat: Math.floor(Date.now() / 1000) });
    const accessToken = Buffer.from(tokenData).toString("base64url");

    return NextResponse.json({
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: 3600 * 24 * 30, // 30 days
      refresh_token: accessToken,
    });
  } catch (error) {
    console.error("OAuth token error:", error);
    return NextResponse.json({ error: "Failed to exchange token" }, { status: 500 });
  }
}
