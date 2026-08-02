import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { projects, tasks } from "@/lib/db/schema"
import { getOrCreateUser } from "@/lib/user-sync"
import { eq, desc, sql, getTableColumns } from "drizzle-orm"
import { ProjectsContent, type Project } from "./projects-content"

async function getProjects(userId: string): Promise<Project[]> {
  const dbUser = await getOrCreateUser(userId)
  if (!dbUser) return []

  const rows = await db
    .select({
      ...getTableColumns(projects),
      taskCount: sql<number>`coalesce(count(${tasks.id}), 0)`.as("task_count"),
      completedCount: sql<number>`coalesce(count(case when ${tasks.status} = 'done' then 1 end), 0)`.as(
        "completed_count"
      ),
    })
    .from(projects)
    .leftJoin(tasks, eq(projects.id, tasks.projectId))
    .where(eq(projects.userId, dbUser.id))
    .groupBy(projects.id)
    .orderBy(desc(projects.isPinned), desc(projects.createdAt))
    .limit(200)

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    emoji: row.emoji,
    color: row.color,
    taskCount: Number(row.taskCount) || 0,
    completedTasks: Number(row.completedCount) || 0,
  }))
}

export default async function ProjectsPage() {
  const { userId } = await auth()
  const initialProjects = userId ? await getProjects(userId) : []

  return <ProjectsContent initialProjects={initialProjects} />
}
