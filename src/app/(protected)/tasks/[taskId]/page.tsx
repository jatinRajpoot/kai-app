import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { tasks, comments, users } from "@/lib/db/schema"
import { getOrCreateUser } from "@/lib/user-sync"
import { eq, and, asc, desc } from "drizzle-orm"
import { fromDueDate } from "@/lib/date"
import { TaskDetailContent } from "./task-detail-content"
import { notFound } from "next/navigation"

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ taskId: string }>
}) {
  const { taskId } = await params
  const { userId } = await auth()
  if (!userId) return null

  const dbUser = await getOrCreateUser(userId)
  if (!dbUser) notFound()

  // Fetch task + subtasks + comments in parallel (single server round-trip for the page)
  const [taskRows, subtaskRows, commentRows] = await Promise.all([
    db
      .select({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        status: tasks.status,
        priority: tasks.priority,
        dueDate: tasks.dueDate,
        projectId: tasks.projectId,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
      })
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, dbUser.id)))
      .limit(1),

    db
      .select({
        id: tasks.id,
        title: tasks.title,
        status: tasks.status,
        sortOrder: tasks.sortOrder,
        createdAt: tasks.createdAt,
      })
      .from(tasks)
      .where(eq(tasks.parentId, taskId))
      .orderBy(asc(tasks.sortOrder), asc(tasks.createdAt))
      .limit(100),

    db
      .select({
        id: comments.id,
        content: comments.content,
        createdAt: comments.createdAt,
        authorName: users.name,
        authorEmail: users.email,
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.taskId, taskId))
      .orderBy(desc(comments.createdAt))
      .limit(100),
  ])

  const task = taskRows[0]
  if (!task) notFound()

  return (
    <TaskDetailContent
      taskId={taskId}
      initialTask={{
        id: task.id,
        title: task.title,
        description: task.description,
        status: task.status as "todo" | "in_progress" | "done" | "cancelled",
        priority: task.priority as "urgent" | "high" | "medium" | "low" | "none",
        dueDate: fromDueDate(task.dueDate),
        projectId: task.projectId,
        createdAt: task.createdAt.toISOString(),
        updatedAt: task.updatedAt.toISOString(),
      }}
      initialSubtasks={subtaskRows.map((s) => ({
        id: s.id,
        title: s.title,
        completed: s.status === "done",
      }))}
      initialComments={commentRows.map((c) => ({
        id: c.id,
        author: c.authorName || c.authorEmail || "You",
        content: c.content,
        time: c.createdAt.toISOString(),
      }))}
    />
  )
}
