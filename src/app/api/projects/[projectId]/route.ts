import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { projects } from '@/lib/db/schema'
import { updateProjectSchema } from '@/lib/validations/task'
import { eq, and } from 'drizzle-orm'
import { getOrCreateUser } from '@/lib/user-sync'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { projectId } = await params

    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, dbUser.id)))
      .limit(1)

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    return NextResponse.json(project)
  } catch (error) {
    console.error('GET /api/projects/[projectId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { projectId } = await params

    const [existingProject] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, dbUser.id)))
      .limit(1)

    if (!existingProject) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    const body = await request.json()
    const parsed = updateProjectSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const updatePayload: Record<string, unknown> = {}

    if (parsed.data.name !== undefined) updatePayload.name = parsed.data.name
    if (parsed.data.description !== undefined) updatePayload.description = parsed.data.description
    if (parsed.data.icon !== undefined) updatePayload.icon = parsed.data.icon
    if (parsed.data.emoji !== undefined) updatePayload.emoji = parsed.data.emoji
    if (parsed.data.color !== undefined) updatePayload.color = parsed.data.color
    if (parsed.data.isPinned !== undefined) updatePayload.isPinned = parsed.data.isPinned
    if (parsed.data.isArchived !== undefined) updatePayload.isArchived = parsed.data.isArchived

    updatePayload.updatedAt = new Date()

    const [updatedProject] = await db
      .update(projects)
      .set(updatePayload)
      .where(eq(projects.id, projectId))
      .returning()

    return NextResponse.json(updatedProject)
  } catch (error) {
    console.error('PATCH /api/projects/[projectId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const dbUser = await getOrCreateUser()
    if (!dbUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { projectId } = await params

    const [existingProject] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, dbUser.id)))
      .limit(1)

    if (!existingProject) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    await db.delete(projects).where(eq(projects.id, projectId))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/projects/[projectId] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
