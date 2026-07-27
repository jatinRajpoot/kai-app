import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { tasks, projects } from "@/lib/db/schema"
import { getOrCreateUser } from "@/lib/user-sync"
import { eq, isNotNull } from "drizzle-orm"
import { CalendarContent, type CalendarTask } from "./calendar-content"

export const dynamic = "force-dynamic"

async function getCalendarTasks(userId: string): Promise<CalendarTask[]> {
  const dbUser = await getOrCreateUser(userId)
  if (!dbUser) return []

  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      dueDate: tasks.dueDate,
      priority: tasks.priority,
      projectName: projects.name,
    })
    .from(tasks)
    .leftJoin(projects, eq(tasks.projectId, projects.id))
    .where(eq(tasks.userId, dbUser.id))

  return rows
    .filter((r) => r.dueDate !== null)
    .map((r) => ({
      id: r.id,
      title: r.title,
      date: new Date(r.dueDate!).toISOString().split("T")[0],
      priority: r.priority as CalendarTask["priority"],
      projectName: r.projectName,
    }))
}

export default async function CalendarPage() {
  const { userId } = await auth()
  const initialTasks = userId ? await getCalendarTasks(userId) : []

  return <CalendarContent initialTasks={initialTasks} />
}
