import { cache } from "react";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

/**
 * Deduplicate user lookups within a single request.
 * Without React.cache, layout + page + nested fetches can each hit Neon.
 */
export const getOrCreateUser = cache(async function getOrCreateUser(
  providedUserId?: string
) {
  const authObject = providedUserId ? undefined : await auth();
  const userId = providedUserId || authObject?.userId;
  if (!userId) return null;

  const [existing] = await db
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
    .where(eq(users.clerkId, userId))
    .limit(1);

  if (existing) return existing;

  // Prefer a real email from the session claims when available instead of a
  // placeholder. sessionClaims.email is only present when the app requests it
  // in the Clerk dashboard; otherwise we fall back to a placeholder that the
  // profile/avatar flows replace later via syncUserFromClerk.
  const sessionEmail =
    (authObject?.sessionClaims as Record<string, unknown> | null | undefined)
      ?.email as string | undefined;
  const email = sessionEmail || `${userId}@placeholder.com`;

  try {
    const [newUser] = await db
      .insert(users)
      .values({
        clerkId: userId,
        email,
      })
      .returning();
    return newUser;
  } catch {
    // Race: another request inserted the same clerkId
    const [retry] = await db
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
      .where(eq(users.clerkId, userId))
      .limit(1);
    return retry ?? null;
  }
});

export async function syncUserFromClerk(clerkUser: {
  id: string;
  emailAddresses: { emailAddress: string }[];
  firstName?: string | null;
  lastName?: string | null;
  imageUrl?: string | null;
}) {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkUser.id))
    .limit(1);

  const name = [clerkUser.firstName, clerkUser.lastName]
    .filter(Boolean)
    .join(" ") || null;
  const email = clerkUser.emailAddresses?.[0]?.emailAddress || "";
  const avatarUrl = clerkUser.imageUrl || null;

  if (existing) {
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (name && name !== existing.name) updates.name = name;
    if (email && email !== existing.email) updates.email = email;
    if (avatarUrl !== existing.avatarUrl) updates.avatarUrl = avatarUrl;

    if (Object.keys(updates).length > 1) {
      const [updated] = await db
        .update(users)
        .set(updates)
        .where(eq(users.clerkId, clerkUser.id))
        .returning();
      return updated;
    }
    return existing;
  }

  const [newUser] = await db
    .insert(users)
    .values({
      clerkId: clerkUser.id,
      email,
      name,
      avatarUrl,
    })
    .returning();

  return newUser;
}
