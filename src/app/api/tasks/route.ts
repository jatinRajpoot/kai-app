import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks, taskLabels, projects } from '@/lib/db/schema'
import { createTaskSchema } from '@/lib/validations/task'
import { eq, desc, and } from 'drizzle-orm'
import { getAuthenticatedApiUser } from '@/lib/auth-api'

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const dbUser = await getAuthenticatedApiUser(request)
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const statusFilter = searchParams.get('status')
    const priorityFilter = searchParams.get('priority')
    const projectIdFilter = searchParams.get('projectId')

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
          statusFilter ? eq(tasks.status, statusFilter as any) : undefined,
          priorityFilter ? eq(tasks.priority, priorityFilter as any) : undefined,
          projectIdFilter ? eq(tasks.projectId, projectIdFilter) : undefined
        )
      )
      .orderBy(desc(tasks.createdAt))

    return NextResponse.json(userTasks)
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
        dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null,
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
