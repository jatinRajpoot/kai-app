import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { projects, tasks } from "@/lib/db/schema"
import { getOrCreateUser } from "@/lib/user-sync"
import { eq, and, desc } from "drizzle-orm"
import { fromDueDate } from "@/lib/date"
import { ProjectDetailContent } from "./project-detail-content"
import { notFound } from "next/navigation"

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>
}) {
  const { projectId } = await params
  const { userId } = await auth()
  if (!userId) return null

  const dbUser = await getOrCreateUser(userId)
  if (!dbUser) notFound()

  const [projectRows, projectTasks] = await Promise.all([
    db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.userId, dbUser.id)))
      .limit(1),
    db
      .select({
        id: tasks.id,
        title: tasks.title,
        priority: tasks.priority,
        status: tasks.status,
        dueDate: tasks.dueDate,
      })
      .from(tasks)
      .where(and(eq(tasks.projectId, projectId), eq(tasks.userId, dbUser.id)))
      .orderBy(desc(tasks.createdAt))
      .limit(200),
  ])

  const project = projectRows[0]
  if (!project) notFound()

  return (
    <ProjectDetailContent
      projectId={projectId}
      initialProject={{
        id: project.id,
        name: project.name,
        description: project.description,
        emoji: project.emoji,
      }}
      initialTasks={projectTasks.map((t) => ({
        id: t.id,
        title: t.title,
        priority: t.priority as "urgent" | "high" | "medium" | "low" | "none",
        status: t.status as "todo" | "in_progress" | "done" | "cancelled",
        dueDate: fromDueDate(t.dueDate),
      }))}
    />
  )
}
