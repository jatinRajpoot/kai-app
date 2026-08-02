import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks, taskLabels } from '@/lib/db/schema'
import { updateTaskSchema } from '@/lib/validations/task'
import { eq, and } from 'drizzle-orm'
import { getAuthenticatedApiUser } from '@/lib/auth-api'
import { toDueDate, fromDueDate } from '@/lib/date'
import { jsonResponse } from '@/lib/http'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const dbUser = await getAuthenticatedApiUser(request)
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { taskId } = await params

    const [task] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, dbUser.id)))
      .limit(1)

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    return jsonResponse({ ...task, dueDate: fromDueDate(task.dueDate) })
  } catch (error) {
    console.error('GET /api/tasks/[taskId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const dbUser = await getAuthenticatedApiUser(request)
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { taskId } = await params

    const [existingTask] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, dbUser.id)))
      .limit(1)

    if (!existingTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    const body = await request.json()
    const parsed = updateTaskSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { labelIds, ...taskUpdates } = parsed.data

    const updatePayload: Record<string, unknown> = {}

    if (taskUpdates.title !== undefined) updatePayload.title = taskUpdates.title
    if (taskUpdates.description !== undefined) updatePayload.description = taskUpdates.description
    if (taskUpdates.projectId !== undefined) updatePayload.projectId = taskUpdates.projectId
    if (taskUpdates.parentId !== undefined) updatePayload.parentId = taskUpdates.parentId
    if (taskUpdates.status !== undefined) {
      updatePayload.status = taskUpdates.status
      if (taskUpdates.status === 'done') {
        updatePayload.completedAt = new Date()
      } else {
        updatePayload.completedAt = null
      }
    }
    if (taskUpdates.priority !== undefined) updatePayload.priority = taskUpdates.priority
    if (taskUpdates.dueDate !== undefined) {
      updatePayload.dueDate = toDueDate(taskUpdates.dueDate)
    }
    if (taskUpdates.dueTime !== undefined) updatePayload.dueTime = taskUpdates.dueTime
    if (taskUpdates.estimatedMinutes !== undefined) updatePayload.estimatedMinutes = taskUpdates.estimatedMinutes
    if (taskUpdates.actualMinutes !== undefined) updatePayload.actualMinutes = taskUpdates.actualMinutes
    if (taskUpdates.isRecurring !== undefined) updatePayload.isRecurring = taskUpdates.isRecurring
    if (taskUpdates.recurringRule !== undefined) updatePayload.recurringRule = taskUpdates.recurringRule
    if (taskUpdates.sortOrder !== undefined) updatePayload.sortOrder = taskUpdates.sortOrder
    if (taskUpdates.completedAt !== undefined) updatePayload.completedAt = taskUpdates.completedAt ? new Date(taskUpdates.completedAt) : null

    updatePayload.updatedAt = new Date()

    const [updatedTask] = await db
      .update(tasks)
      .set(updatePayload)
      .where(eq(tasks.id, taskId))
      .returning()

    if (labelIds !== undefined) {
      // Replace labels atomically in a single transaction (one round-trip)
      await db.transaction(async (tx) => {
        await tx.delete(taskLabels).where(eq(taskLabels.taskId, taskId))
        if (labelIds.length > 0) {
          await tx.insert(taskLabels).values(
            labelIds.map((labelId) => ({
              taskId,
              labelId,
            }))
          )
        }
      })
    }

    return NextResponse.json({ ...updatedTask, dueDate: fromDueDate(updatedTask.dueDate) })
  } catch (error) {
    console.error('PATCH /api/tasks/[taskId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const dbUser = await getAuthenticatedApiUser(request)
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { taskId } = await params

    const [existingTask] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, dbUser.id)))
      .limit(1)

    if (!existingTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 })
    }

    await db.delete(tasks).where(eq(tasks.id, taskId))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/tasks/[taskId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
