import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks, taskLabels, projects } from '@/lib/db/schema'
import { createTaskSchema } from '@/lib/validations/task'
import { eq, desc, lt, and } from 'drizzle-orm'
import { getAuthenticatedApiUser } from '@/lib/auth-api'
import { toDueDate, fromDueDate } from '@/lib/date'
import { jsonResponse } from '@/lib/http'

export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 200;

export async function GET(request: NextRequest) {
  try {
    const dbUser = await getAuthenticatedApiUser(request)
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = request.nextUrl
    const statusFilter = searchParams.get('status')
    const priorityFilter = searchParams.get('priority')
    const projectIdFilter = searchParams.get('projectId')
    const cursor = searchParams.get('cursor')
    const requestedLimit = Number(searchParams.get('limit'))
    const limit = Number.isFinite(requestedLimit) && requestedLimit > 0
      ? Math.min(requestedLimit, MAX_LIMIT)
      : DEFAULT_LIMIT

    // Only columns consumers need — avoids shipping unused task fields over the wire
    const userTasks = await db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        status: tasks.status,
        priority: tasks.priority,
        dueDate: tasks.dueDate,
        dueTime: tasks.dueTime,
        completedAt: tasks.completedAt,
        projectId: tasks.projectId,
        projectName: projects.name,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
      })
      .from(tasks)
      .leftJoin(projects, eq(tasks.projectId, projects.id))
      .where(
        and(
          eq(tasks.userId, dbUser.id),
          statusFilter
            ? eq(tasks.status, statusFilter as "todo" | "in_progress" | "done" | "cancelled")
            : undefined,
          priorityFilter
            ? eq(tasks.priority, priorityFilter as "urgent" | "high" | "medium" | "low" | "none")
            : undefined,
          projectIdFilter ? eq(tasks.projectId, projectIdFilter) : undefined,
          cursor ? lt(tasks.createdAt, new Date(cursor)) : undefined
        )
      )
      .orderBy(desc(tasks.createdAt))
      .limit(limit + 1)

    const hasMore = userTasks.length > limit
    const pageRows = hasMore ? userTasks.slice(0, limit) : userTasks

    const serialized = pageRows.map((t) => ({
      ...t,
      dueDate: fromDueDate(t.dueDate),
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    }))

    return jsonResponse({
      tasks: serialized,
      nextCursor: hasMore ? pageRows[pageRows.length - 1]?.createdAt.toISOString() ?? null : null,
    })
  } catch (error) {
    console.error('GET /api/tasks error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const dbUser = await getAuthenticatedApiUser(request)
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = createTaskSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { labelIds, ...taskData } = parsed.data

    const [newTask] = await db
      .insert(tasks)
      .values({
        userId: dbUser.id,
        title: taskData.title,
        description: taskData.description ?? null,
        projectId: taskData.projectId ?? null,
        parentId: taskData.parentId ?? null,
        status: taskData.status ?? 'todo',
        priority: taskData.priority ?? 'none',
        dueDate: taskData.dueDate ? toDueDate(taskData.dueDate) : null,
        dueTime: taskData.dueTime ?? null,
        estimatedMinutes: taskData.estimatedMinutes ?? null,
        isRecurring: taskData.isRecurring ?? false,
        recurringRule: taskData.recurringRule ?? null,
        sortOrder: taskData.sortOrder ?? 0,
      })
      .returning()

    if (labelIds && labelIds.length > 0) {
      await db.insert(taskLabels).values(
        labelIds.map((labelId) => ({
          taskId: newTask.id,
          labelId,
        }))
      )
    }

    return NextResponse.json(newTask, { status: 201 })
  } catch (error) {
    console.error('POST /api/tasks error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
