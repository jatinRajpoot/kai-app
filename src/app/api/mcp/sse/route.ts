import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedApiUser } from "@/lib/auth-api";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedApiUser(request);

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Clerk OAuth Bearer Token required" },
      { status: 401 }
    );
  }

  // Server-Sent Events (SSE) Stream endpoint for ChatGPT MCP integration
  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  // Send initial endpoint connection event
  const initMessage = `event: endpoint\ndata: ${JSON.stringify({
    url: "/api/mcp",
    status: "connected",
    userId: user.id,
  })}\n\n`;

  writer.write(encoder.encode(initMessage));

  return new Response(responseStream.readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
