import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks, comments, users } from '@/lib/db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { getOrCreateUser } from '@/lib/user-sync'
import { jsonResponse } from '@/lib/http'
import { z } from 'zod'

const createCommentSchema = z.object({
  content: z.string().min(1, 'Comment is required').max(5000),
})

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { taskId } = await params

    const [parent] = await db
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, dbUser.id)))
      .limit(1)

    if (!parent) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    const rows = await db
      .select({
        id: comments.id,
        content: comments.content,
        createdAt: comments.createdAt,
        authorName: users.name,
        authorAvatar: users.avatarUrl,
        authorEmail: users.email,
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.taskId, taskId))
      .orderBy(desc(comments.createdAt))
      .limit(100)

    return jsonResponse(rows)
  } catch (error) {
    console.error('GET /api/tasks/[taskId]/comments error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { taskId } = await params

    const [parent] = await db
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, dbUser.id)))
      .limit(1)

    if (!parent) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    const body = await request.json()
    const parsed = createCommentSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const [newComment] = await db
      .insert(comments)
      .values({
        taskId,
        userId: dbUser.id,
        content: parsed.data.content.trim(),
      })
      .returning()

    return NextResponse.json(
      {
        ...newComment,
        authorName: dbUser.name,
        authorAvatar: dbUser.avatarUrl,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('POST /api/tasks/[taskId]/comments error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
