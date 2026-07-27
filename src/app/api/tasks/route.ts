import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks, taskLabels, projects } from '@/lib/db/schema'
import { createTaskSchema } from '@/lib/validations/task'
import { eq, desc } from 'drizzle-orm'
import { getOrCreateUser } from '@/lib/user-sync'

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only columns consumers need — avoids shipping unused task fields over the wire
    const userTasks = await db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        status: tasks.status,
        priority: tasks.priority,
        dueDate: tasks.dueDate,
        completedAt: tasks.completedAt,
        projectId: tasks.projectId,
        projectName: projects.name,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
      })
      .from(tasks)
      .leftJoin(projects, eq(tasks.projectId, projects.id))
      .where(eq(tasks.userId, dbUser.id))
      .orderBy(desc(tasks.createdAt))

    return NextResponse.json(userTasks)
  } catch (error) {
    console.error('GET /api/tasks error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const dbUser = await getOrCreateUser()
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
