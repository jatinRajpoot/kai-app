import { auth } from "@clerk/nextjs/server";
import { cache } from "react";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

/**
 * Resolves the authenticated user for API requests via Clerk session cookies.
 * Uses React.cache to deduplicate lookups per request execution context.
 */
export const getAuthenticatedApiUser = cache(async function getAuthenticatedApiUser() {
  let clerkId: string | null = null;

  try {
    const session = await auth();
    clerkId = session?.userId || null;
  } catch {
    clerkId = null;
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
