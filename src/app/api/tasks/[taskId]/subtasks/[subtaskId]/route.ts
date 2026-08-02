import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { getOrCreateUser } from '@/lib/user-sync'
import { z } from 'zod'

const updateSubtaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  status: z.enum(['todo', 'in_progress', 'done', 'cancelled']).optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string; subtaskId: string }> }
) {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { taskId, subtaskId } = await params

    const [parent] = await db
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, dbUser.id)))
      .limit(1)

    if (!parent) {
      return NextResponse.json({ error: 'Parent task not found' }, { status: 404 })
    }

    const [existing] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, subtaskId), eq(tasks.parentId, taskId)))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Subtask not found' }, { status: 404 })
    }

    const body = await request.json()
    const parsed = updateSubtaskSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const updatePayload: Record<string, unknown> = {}

    if (parsed.data.title !== undefined) updatePayload.title = parsed.data.title
    if (parsed.data.status !== undefined) {
      updatePayload.status = parsed.data.status
      updatePayload.completedAt =
        parsed.data.status === 'done' ? new Date() : null
    }

    updatePayload.updatedAt = new Date()

    const [updated] = await db
      .update(tasks)
      .set(updatePayload)
      .where(eq(tasks.id, subtaskId))
      .returning()

    return NextResponse.json(updated)
  } catch (error) {
    console.error('PATCH /api/tasks/[taskId]/subtasks/[subtaskId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ taskId: string; subtaskId: string }> }
) {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { taskId, subtaskId } = await params

    const [existing] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, subtaskId), eq(tasks.parentId, taskId)))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Subtask not found' }, { status: 404 })
    }

    await db.delete(tasks).where(eq(tasks.id, subtaskId))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/tasks/[taskId]/subtasks/[subtaskId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
