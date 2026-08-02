import { NextResponse } from "next/server";

// Per-user data can't be shared across users, but a short private cache lets the
// browser serve the last response on back/forward navigation instead of
// re-fetching everything over a slow network. Mutations invalidate via the
// existing client-side refetch events.
const GET_CACHE_CONTROL = "private, max-age=60, stale-while-revalidate=60";

export function jsonResponse(
  body: unknown,
  init?: ResponseInit & { status?: number }
) {
  const response = NextResponse.json(body, init);
  if (response.status >= 200 && response.status < 300) {
    response.headers.set("Cache-Control", GET_CACHE_CONTROL);
  }
  return response;
}
