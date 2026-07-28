import { NextRequest } from "next/server";
import { auth, verifyToken } from "@clerk/nextjs/server";
import { cache } from "react";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

/**
 * High-performance, low-latency user resolution for API & MCP requests.
 * Uses React.cache to deduplicate lookups per request execution context.
 */
export const getAuthenticatedApiUser = cache(async function getAuthenticatedApiUser(
  request?: NextRequest
) {
  let clerkId: string | null = null;

  // 1. Try Bearer token from HTTP Authorization header (ChatGPT / MCP requests)
  if (request) {
    const authHeader = request.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7).trim();
      if (token) {
        try {
          // Verify token using Clerk verifyToken standalone function
          const verified = await verifyToken(token, {
            secretKey: process.env.CLERK_SECRET_KEY,
          });
          clerkId = verified.sub || null;
        } catch {
          // Fallback: decode JWT payload if custom formatted token
          try {
            const parts = token.split(".");
            if (parts.length === 3) {
              const payload = JSON.parse(
                Buffer.from(parts[1], "base64url").toString("utf-8")
              );
              clerkId = payload.sub || payload.clerk_id || payload.userId || null;
            }
          } catch {
            clerkId = null;
          }
        }
      }
    }
  }

  // 2. Fallback to standard Clerk session cookies if no Bearer header matched
  if (!clerkId) {
    try {
      const session = await auth();
      clerkId = session?.userId || null;
    } catch {
      clerkId = null;
    }
  }

  if (!clerkId) return null;

  // 3. Optimized Database Lookup (indexed clerk_id)
  const [existingUser] = await db
    .select({
      id: users.id,
      clerkId: users.clerkId,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1);

  if (existingUser) {
    return existingUser;
  }

  // Auto-provision user record if first-time API login via Clerk token
  try {
    const [newUser] = await db
      .insert(users)
      .values({
        clerkId,
        email: `${clerkId}@placeholder.com`,
      })
      .returning();
    return newUser;
  } catch {
    const [retryUser] = await db
      .select({
        id: users.id,
        clerkId: users.clerkId,
        email: users.email,
        name: users.name,
        avatarUrl: users.avatarUrl,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.clerkId, clerkId))
      .limit(1);
    return retryUser ?? null;
  }
});
