import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { tasks } from "@/lib/db/schema"
import { getOrCreateUser } from "@/lib/user-sync"
import { eq, desc, and, gte } from "drizzle-orm"
import { AnalyticsContent, type AnalyticsTask } from "./analytics-content"

export const dynamic = "force-dynamic"

async function getAnalyticsData(userId: string): Promise<{
  tasksList: AnalyticsTask[]
  heatmapWeeks: number[][]
}> {
  const dbUser = await getOrCreateUser(userId)
  if (!dbUser) return { tasksList: [], heatmapWeeks: [] }

  const now = new Date()
  const oneYearAgo = new Date(now)
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)
  oneYearAgo.setHours(0, 0, 0, 0)

  // Fetch tasks and heatmap data in parallel directly on the server
  const [allTasksRows, heatmapTasksRows] = await Promise.all([
    db
      .select({
        id: tasks.id,
        title: tasks.title,
        status: tasks.status,
        priority: tasks.priority,
        completedAt: tasks.completedAt,
        dueDate: tasks.dueDate,
        createdAt: tasks.createdAt,
      })
      .from(tasks)
      .where(eq(tasks.userId, dbUser.id))
      .orderBy(desc(tasks.createdAt)),

    db
      .select({
        completedAt: tasks.completedAt,
        createdAt: tasks.createdAt,
      })
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, dbUser.id),
          gte(tasks.createdAt, oneYearAgo)
        )
      ),
  ])

  const tasksList: AnalyticsTask[] = allTasksRows.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
  }))

  const dayCounts: Record<string, number> = {}
  for (const t of heatmapTasksRows) {
    const dateStr = t.completedAt
      ? new Date(t.completedAt).toISOString().slice(0, 10)
      : new Date(t.createdAt).toISOString().slice(0, 10)
    dayCounts[dateStr] = (dayCounts[dateStr] || 0) + 1
  }

  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const dayOfWeek = today.getDay()

  const heatmapWeeks: number[][] = []
  for (let w = 51; w >= 0; w--) {
    const week: number[] = []
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(today)
      cellDate.setDate(today.getDate() - (w * 7 + (dayOfWeek - d)))
      if (cellDate < oneYearAgo || cellDate > now) {
        week.push(0)
        continue
      }
      const key = cellDate.toISOString().slice(0, 10)
      const count = dayCounts[key] || 0
      if (count === 0) week.push(0)
      else if (count <= 1) week.push(1)
      else if (count <= 3) week.push(2)
      else if (count <= 5) week.push(3)
      else week.push(4)
    }
    heatmapWeeks.push(week)
  }

  return { tasksList, heatmapWeeks }
}

export default async function AnalyticsPage() {
  const { userId } = await auth()
  const { tasksList, heatmapWeeks } = userId
    ? await getAnalyticsData(userId)
    : { tasksList: [], heatmapWeeks: [] }

  return <AnalyticsContent initialTasks={tasksList} initialHeatmap={heatmapWeeks} />
}
