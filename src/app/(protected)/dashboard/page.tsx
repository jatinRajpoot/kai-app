import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { tasks, projects } from "@/lib/db/schema"
import { getOrCreateUser } from "@/lib/user-sync"
import { eq, desc } from "drizzle-orm"
import { DashboardContent, type DashboardTask } from "./dashboard-content"
import { fromDueDate } from "@/lib/date"

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

async function getDashboardTasksAndUser(userId: string): Promise<{
  initialTasks: DashboardTask[]
  firstName: string
}> {
  const dbUser = await getOrCreateUser(userId)
  if (!dbUser) {
    return { initialTasks: [], firstName: "there" }
  }

  const firstName = dbUser.name ? dbUser.name.split(" ")[0] : "there"

  // Select only columns the dashboard UI needs — smaller payloads from Neon
  const rows = await db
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
    .limit(200)

  const initialTasks = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status as DashboardTask["status"],
    priority: row.priority as DashboardTask["priority"],
    dueDate: fromDueDate(row.dueDate),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    projectId: row.projectId,
    projectName: row.projectName,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }))

  return { initialTasks, firstName }
}

export default async function DashboardPage() {
  const { userId } = await auth()
  const { initialTasks, firstName } = userId
    ? await getDashboardTasksAndUser(userId)
    : { initialTasks: [], firstName: "there" }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
      {/* LCP element */}
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
        {getGreeting()}, {firstName}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Here&apos;s what&apos;s on your plate today.
      </p>

      <DashboardContent initialTasks={initialTasks} />
    </div>
  )
}
