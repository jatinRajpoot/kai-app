import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { projects, tasks } from '@/lib/db/schema'
import { createProjectSchema } from '@/lib/validations/task'
import { eq, desc, sql } from 'drizzle-orm'
import { getAuthenticatedApiUser } from '@/lib/auth-api'
import { jsonResponse } from '@/lib/http'

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const dbUser = await getAuthenticatedApiUser(request)
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userProjects = await db
      .select({
        id: projects.id,
        name: projects.name,
        description: projects.description,
        emoji: projects.emoji,
        color: projects.color,
        isPinned: projects.isPinned,
        createdAt: projects.createdAt,
        taskCount: sql<number>`coalesce(count(${tasks.id}), 0)`.as('task_count'),
        completedTasks: sql<number>`coalesce(count(case when ${tasks.status} = 'done' then 1 end), 0)`.as('completed_tasks'),
      })
      .from(projects)
      .leftJoin(tasks, eq(projects.id, tasks.projectId))
      .where(eq(projects.userId, dbUser.id))
      .groupBy(projects.id)
      .orderBy(desc(projects.isPinned), desc(projects.createdAt))
      .limit(200)

    return jsonResponse(userProjects)
  } catch (error) {
    console.error('GET /api/projects error:', error)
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
    const parsed = createProjectSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const [newProject] = await db
      .insert(projects)
      .values({
        userId: dbUser.id,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        icon: parsed.data.icon ?? null,
        emoji: parsed.data.emoji ?? null,
        color: parsed.data.color ?? null,
      })
      .returning()

    return NextResponse.json(newProject, { status: 201 })
  } catch (error) {
    console.error('POST /api/projects error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
