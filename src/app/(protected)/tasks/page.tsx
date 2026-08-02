import { auth } from '@clerk/nextjs/server'
import { db } from '@/lib/db'
import { tasks, projects } from '@/lib/db/schema'
import { getOrCreateUser } from '@/lib/user-sync'
import { eq, desc } from 'drizzle-orm'
import { TasksContent } from './tasks-content'
import type { TaskRowTask } from '@/components/tasks/task-row'
import { fromDueDate } from '@/lib/date'

async function getTasks(userId: string): Promise<TaskRowTask[]> {
  const dbUser = await getOrCreateUser(userId)
  if (!dbUser) return []

  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      projectName: projects.name,
    })
    .from(tasks)
    .leftJoin(projects, eq(tasks.projectId, projects.id))
    .where(eq(tasks.userId, dbUser.id))
    .orderBy(desc(tasks.createdAt))
    .limit(200)

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    status: row.status as TaskRowTask['status'],
    priority: row.priority as TaskRowTask['priority'],
    dueDate: fromDueDate(row.dueDate),
    projectName: row.projectName,
  }))
}

export default async function TasksPage() {
  const { userId } = await auth()
  const initialTasks = userId ? await getTasks(userId) : []

  return <TasksContent initialTasks={initialTasks} />
}
