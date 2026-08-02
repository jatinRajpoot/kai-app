"use client"

import { useState, useEffect, useCallback, useMemo, memo } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import {
  CalendarDays,
  Loader2,
  CheckCircle2,
  Timer,
  Plus,
  Calendar,
  AlertTriangle,
  ArrowRight,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

// Heavy form/validation (zod + react-hook-form) only loads on demand when dialogs open
const CreateTaskDialog = dynamic(
  () =>
    import("@/components/tasks/create-task-dialog").then(
      (m) => m.CreateTaskDialog
    ),
  { ssr: false }
)

const TaskDetailPanel = dynamic(
  () =>
    import("@/components/tasks/task-detail-panel").then(
      (m) => m.TaskDetailPanel
    ),
  { ssr: false }
)

export type TaskStatus = "todo" | "in_progress" | "done" | "cancelled"
export type TaskPriority = "urgent" | "high" | "medium" | "low" | "none"

export interface DashboardTask {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  completedAt: string | null
  projectId: string | null
  projectName: string | null
  createdAt: string
  updatedAt: string
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  if (date.toDateString() === today.toDateString()) return "Today"
  if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow"

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function isOverdue(dateStr: string): boolean {
  // dateStr is YYYY-MM-DD; compare as a local date so "today" is not overdue.
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const now = new Date()
    const todayKey = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-")
    return dateStr < todayKey
  }
  return new Date(dateStr) < new Date(new Date().toDateString())
}

function isToday(dateStr: string): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const now = new Date()
    const todayKey = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-")
    return dateStr === todayKey
  }
  const date = new Date(dateStr)
  const today = new Date()
  return date.toDateString() === today.toDateString()
}

function priorityColor(priority: TaskPriority): string {
  switch (priority) {
    case "urgent":
      return "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30"
    case "high":
      return "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30"
    case "medium":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
    case "low":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30"
    default:
      return "bg-muted text-muted-foreground border-border"
  }
}

function statusBadgeVariant(status: TaskStatus) {
  switch (status) {
    case "done":
      return "success" as const
    case "in_progress":
      return "warning" as const
    default:
      return "secondary" as const
  }
}

function statusLabel(status: TaskStatus): string {
  switch (status) {
    case "todo":
      return "To Do"
    case "in_progress":
      return "In Progress"
    case "done":
      return "Done"
    case "cancelled":
      return "Cancelled"
  }
}

interface StatCardProps {
  label: string
  value: number
  icon: React.ReactNode
  color: string
  bg: string
}

const StatCard = memo(function StatCard({ label, value, icon, color, bg }: StatCardProps) {
  return (
    <Card variant="hover">
      <CardContent className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
        <div className={`rounded-xl p-2.5 shrink-0 ${bg}`}>
          <span className={color}>{icon}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{value}</p>
          <p className="text-xs sm:text-sm text-muted-foreground truncate">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
})

interface TaskItemProps {
  task: DashboardTask
  onSelect: (task: DashboardTask) => void
  showDueDate?: boolean
  isOverdueItem?: boolean
}

const TaskItem = memo(function TaskItem({ task, onSelect, showDueDate, isOverdueItem }: TaskItemProps) {
  return (
    <div
      onClick={() => onSelect(task)}
      className={`flex flex-wrap sm:flex-nowrap cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3.5 py-3 transition-colors ${
        isOverdueItem
          ? "border-red-500/30 bg-red-500/5 hover:bg-red-500/10"
          : "border-border bg-card hover:bg-accent/50"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">
          {task.title}
        </p>
        {isOverdueItem && task.dueDate && (
          <p className="mt-0.5 text-xs font-medium text-red-500">
            Due {formatDate(task.dueDate)}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {showDueDate && !isOverdueItem && task.dueDate && (
          <span className="text-xs text-muted-foreground">
            {formatDate(task.dueDate)}
          </span>
        )}
        {!isOverdueItem && (
          <Badge
            variant={statusBadgeVariant(task.status)}
            className="shrink-0 text-[11px]"
          >
            {statusLabel(task.status)}
          </Badge>
        )}
        <Badge
          className={`shrink-0 border text-[11px] ${priorityColor(task.priority)}`}
        >
          {task.priority}
        </Badge>
      </div>
    </div>
  )
})

export function DashboardContent({
  initialTasks,
}: {
  initialTasks: DashboardTask[]
}) {
  const [tasks, setTasks] = useState<DashboardTask[]>(initialTasks)
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<DashboardTask | null>(null)
  const router = useRouter()

  const refreshTasks = useCallback(() => {
    fetch("/api/tasks")
      .then((r) => r.json())
      .then((data) => {
        setTasks(data?.tasks && Array.isArray(data.tasks) ? data.tasks : [])
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const handler = () => refreshTasks()
    window.addEventListener("task-created", handler)
    const newTaskHandler = () => setCreateOpen(true)
    window.addEventListener("kai:new-task", newTaskHandler)
    return () => {
      window.removeEventListener("task-created", handler)
      window.removeEventListener("kai:new-task", newTaskHandler)
    }
  }, [refreshTasks])

  const tasksDueToday = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.dueDate &&
          isToday(t.dueDate) &&
          t.status !== "done" &&
          t.status !== "cancelled"
      ),
    [tasks]
  )

  const inProgressTasks = useMemo(
    () => tasks.filter((t) => t.status === "in_progress"),
    [tasks]
  )

  const completedToday = useMemo(
    () =>
      tasks.filter(
        (t) => t.status === "done" && t.completedAt && isToday(t.completedAt)
      ),
    [tasks]
  )

  const overdueTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.dueDate &&
          isOverdue(t.dueDate) &&
          t.status !== "done" &&
          t.status !== "cancelled"
      ),
    [tasks]
  )

  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            t.dueDate &&
            !isOverdue(t.dueDate) &&
            t.status !== "done" &&
            t.status !== "cancelled" &&
            !isToday(t.dueDate)
        )
        .sort(
          (a, b) =>
            new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()
        )
        .slice(0, 5),
    [tasks]
  )

  const recentlyCompleted = useMemo(
    () =>
      tasks
        .filter((t) => t.status === "done")
        .sort((a, b) => {
          if (a.completedAt && b.completedAt) {
            return (
              new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
            )
          }
          return 0
        })
        .slice(0, 5),
    [tasks]
  )

  const handleSelectTask = useCallback((task: DashboardTask) => {
    setSelectedTask(task)
  }, [])

  return (
    <>
      <div className="mt-6 sm:mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Tasks Due Today"
          value={tasksDueToday.length}
          icon={<CalendarDays className="h-5 w-5" />}
          color="text-blue-600 dark:text-blue-400"
          bg="bg-blue-500/10"
        />
        <StatCard
          label="In Progress"
          value={inProgressTasks.length}
          icon={<Loader2 className="h-5 w-5" />}
          color="text-amber-600 dark:text-amber-400"
          bg="bg-amber-500/10"
        />
        <StatCard
          label="Completed Today"
          value={completedToday.length}
          icon={<CheckCircle2 className="h-5 w-5" />}
          color="text-green-600 dark:text-green-400"
          bg="bg-green-500/10"
        />
        <StatCard
          label="Total Tasks"
          value={tasks.length}
          icon={<Timer className="h-5 w-5" />}
          color="text-purple-600 dark:text-purple-400"
          bg="bg-purple-500/10"
        />
      </div>

      <div className="mt-4 sm:mt-6">
        <div className="flex flex-wrap gap-2.5 sm:gap-3">
          <Button onClick={() => setCreateOpen(true)} size="sm" className="sm:text-sm">
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="sm:text-sm"
            onClick={() => router.push("/calendar")}
          >
            <Calendar className="h-4 w-4" />
            View Calendar
          </Button>
        </div>
      </div>

      <div className="mt-8 sm:mt-10">
        <h2 className="text-base sm:text-lg font-bold text-foreground">
          Today&apos;s Tasks
        </h2>
        <div className="mt-3 space-y-2">
          {tasksDueToday.length === 0 ? (
            <p className="py-6 sm:py-8 text-center text-xs sm:text-sm text-muted-foreground border border-dashed border-border/70 rounded-2xl">
              No tasks due today. Enjoy your day!
            </p>
          ) : (
            tasksDueToday.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onSelect={handleSelectTask}
              />
            ))
          )}
        </div>
      </div>

      {overdueTasks.length > 0 && (
        <div className="mt-6 sm:mt-8">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-red-500" />
            <h2 className="text-base sm:text-lg font-bold text-red-600 dark:text-red-400">Overdue</h2>
            <Badge variant="destructive" className="text-[11px]">{overdueTasks.length}</Badge>
          </div>
          <div className="mt-3 space-y-2">
            {overdueTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onSelect={handleSelectTask}
                isOverdueItem
              />
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 sm:mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-foreground">Upcoming</h2>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground text-xs sm:text-sm"
            onClick={() => router.push("/tasks")}
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-3 space-y-2">
          {upcomingTasks.length === 0 ? (
            <p className="py-6 sm:py-8 text-center text-xs sm:text-sm text-muted-foreground border border-dashed border-border/70 rounded-2xl">
              No upcoming tasks
            </p>
          ) : (
            upcomingTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onSelect={handleSelectTask}
                showDueDate
              />
            ))
          )}
        </div>
      </div>

      <Separator className="my-8 sm:my-10" />

      <div>
        <h2 className="text-base sm:text-lg font-bold text-foreground">
          Recently Completed
        </h2>
        <div className="mt-3 space-y-2">
          {recentlyCompleted.length === 0 ? (
            <p className="py-6 sm:py-8 text-center text-xs sm:text-sm text-muted-foreground border border-dashed border-border/70 rounded-2xl">
              No completed tasks yet
            </p>
          ) : (
            recentlyCompleted.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-card/50 px-4 py-3 opacity-60"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-green-500" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs sm:text-sm font-medium text-muted-foreground line-through">
                    {task.title}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {createOpen && (
        <CreateTaskDialog open={createOpen} onOpenChange={setCreateOpen} />
      )}

      {selectedTask && (
        <TaskDetailPanel
          task={{
            id: selectedTask.id,
            title: selectedTask.title,
            status: selectedTask.status,
            priority: selectedTask.priority,
            description: selectedTask.description || "",
            dueDate: selectedTask.dueDate,
            projectName: selectedTask.projectName || null,
            subtasks: [],
            labels: [],
            comments: [],
            createdAt: selectedTask.createdAt,
            updatedAt: selectedTask.updatedAt,
          }}
          onClose={() => setSelectedTask(null)}
          onDeleted={() => {
            setTasks((prev) => prev.filter((t) => t.id !== selectedTask.id))
            refreshTasks()
          }}
        />
      )}
    </>
  )
}
