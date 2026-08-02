import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { comments } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { getOrCreateUser } from '@/lib/user-sync'
import { z } from 'zod'

const updateCommentSchema = z.object({
  content: z.string().min(1).max(5000),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string; commentId: string }> }
) {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { taskId, commentId } = await params

    const [existing] = await db
      .select()
      .from(comments)
      .where(
        and(
          eq(comments.id, commentId),
          eq(comments.taskId, taskId),
          eq(comments.userId, dbUser.id)
        )
      )
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 })
    }

    const body = await request.json()
    const parsed = updateCommentSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const [updated] = await db
      .update(comments)
      .set({ content: parsed.data.content.trim(), updatedAt: new Date() })
      .where(eq(comments.id, commentId))
      .returning()

    return NextResponse.json(updated)
  } catch (error) {
    console.error('PATCH /api/tasks/[taskId]/comments/[commentId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ taskId: string; commentId: string }> }
) {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { taskId, commentId } = await params

    const [existing] = await db
      .select()
      .from(comments)
      .where(
        and(
          eq(comments.id, commentId),
          eq(comments.taskId, taskId),
          eq(comments.userId, dbUser.id)
        )
      )
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 })
    }

    await db.delete(comments).where(eq(comments.id, commentId))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/tasks/[taskId]/comments/[commentId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
