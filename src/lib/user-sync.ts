import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function getOrCreateUser(providedUserId?: string) {
  const userId = providedUserId || (await auth()).userId;
  if (!userId) return null;

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, userId))
    .limit(1);

  if (existing) return existing;

  const [newUser] = await db
    .insert(users)
    .values({
      clerkId: userId,
      email: `${userId}@placeholder.com`,
    })
    .returning();

  return newUser;
}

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
