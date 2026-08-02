import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks } from '@/lib/db/schema'
import { eq, and, asc } from 'drizzle-orm'
import { getOrCreateUser } from '@/lib/user-sync'
import { jsonResponse } from '@/lib/http'
import { z } from 'zod'

const createSubtaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(500),
  description: z.string().optional(),
  priority: z.enum(['urgent', 'high', 'medium', 'low', 'none']).optional(),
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

    const subtasks = await db
      .select({
        id: tasks.id,
        title: tasks.title,
        status: tasks.status,
        priority: tasks.priority,
        dueDate: tasks.dueDate,
        sortOrder: tasks.sortOrder,
        createdAt: tasks.createdAt,
      })
      .from(tasks)
      .where(eq(tasks.parentId, taskId))
      .orderBy(asc(tasks.sortOrder), asc(tasks.createdAt))
      .limit(100)

    return jsonResponse(subtasks)
  } catch (error) {
    console.error('GET /api/tasks/[taskId]/subtasks error:', error)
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

    const body = await request.json()
    const parsed = createSubtaskSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    // Parent-ownership check and next sortOrder are independent — run in parallel
    const [parent, nextSort] = await Promise.all([
      db
        .select({ id: tasks.id })
        .from(tasks)
        .where(and(eq(tasks.id, taskId), eq(tasks.userId, dbUser.id)))
        .limit(1),
      db
        .select({ sortOrder: tasks.sortOrder })
        .from(tasks)
        .where(eq(tasks.parentId, taskId))
        .orderBy(asc(tasks.sortOrder))
        .limit(1),
    ])

    if (!parent[0]) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    const [newSubtask] = await db
      .insert(tasks)
      .values({
        userId: dbUser.id,
        parentId: taskId,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        priority: parsed.data.priority ?? 'none',
        status: 'todo',
        sortOrder: (nextSort[0]?.sortOrder ?? 0) - 1,
      })
      .returning()

    return NextResponse.json(newSubtask, { status: 201 })
  } catch (error) {
    console.error('POST /api/tasks/[taskId]/subtasks error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
