"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useParams } from "next/navigation"
import {
  ArrowLeft,
  Plus,
  MoreHorizontal,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  Pencil,
} from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { EmptyState } from "@/components/ui/empty-state"
import { useToast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

type Priority = "urgent" | "high" | "medium" | "low"
type TaskStatus = "todo" | "in_progress" | "done" | "cancelled"

interface Task {
  id: string
  title: string
  priority: Priority
  status: TaskStatus
  dueDate: string | null
}

interface ProjectData {
  id: string
  name: string
  description: string | null
  emoji: string | null
}

const priorityConfig: Record<Priority, { color: string; icon: React.ReactNode }> = {
  urgent: { color: "bg-red-500", icon: <AlertCircle className="h-3.5 w-3.5 text-red-500" /> },
  high: { color: "bg-orange-500", icon: <AlertCircle className="h-3.5 w-3.5 text-orange-500" /> },
  medium: { color: "bg-yellow-500", icon: <Clock className="h-3.5 w-3.5 text-yellow-500" /> },
  low: { color: "bg-blue-400", icon: <Clock className="h-3.5 w-3.5 text-blue-400" /> },
}

const statusConfig: Record<string, { label: string; color: string }> = {
  todo: { label: "To Do", color: "bg-gray-100 text-gray-600" },
  in_progress: { label: "In Progress", color: "bg-blue-50 text-blue-600" },
  done: { label: "Done", color: "bg-green-50 text-green-600" },
  cancelled: { label: "Cancelled", color: "bg-gray-50 text-gray-400" },
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

export default function ProjectDetailPage() {
  const params = useParams()
  const projectId = params.projectId as string
  const { toast } = useToast()

  const [project, setProject] = React.useState<ProjectData | null>(null)
  const [tasks, setTasks] = React.useState<Task[]>([])
  const [loading, setLoading] = React.useState(true)
  const [newTaskTitle, setNewTaskTitle] = React.useState("")
  const [newTaskPriority, setNewTaskPriority] = React.useState<Priority>("medium")
  const [addTaskOpen, setAddTaskOpen] = React.useState(false)
  const [addingTask, setAddingTask] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    Promise.all([
      fetch(`/api/projects/${projectId}`),
      fetch("/api/tasks"),
    ])
      .then(async ([projectRes, tasksRes]) => {
        if (cancelled) return
        if (projectRes.ok) {
          const projectData = await projectRes.json()
          setProject(projectData)
        }
        if (tasksRes.ok) {
          const allTasks = await tasksRes.json()
          if (Array.isArray(allTasks)) {
            setTasks(
              allTasks
                .filter((t: Record<string, unknown>) => t.projectId === projectId)
                .map((t: Record<string, unknown>) => ({
                  id: t.id as string,
                  title: t.title as string,
                  priority: t.priority as Priority,
                  status: t.status as TaskStatus,
                  dueDate: t.dueDate as string | null,
                }))
            )
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [projectId])

  const completedCount = tasks.filter((t) => t.status === "done").length
  const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0

  const toggleTask = async (taskId: string, currentStatus: TaskStatus) => {
    const newStatus: TaskStatus = currentStatus === "done" ? "todo" : "done"
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    )
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
    } catch {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: currentStatus } : t))
      )
    }
  }

  const addTask = async () => {
    if (!newTaskTitle.trim()) return
    setAddingTask(true)
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTaskTitle.trim(),
          projectId,
          priority: newTaskPriority,
          status: "todo",
        }),
      })
      if (!res.ok) throw new Error("Failed")
      const newTask = await res.json()
      setTasks((prev) => [
        { id: newTask.id, title: newTask.title, priority: newTask.priority, status: newTask.status, dueDate: newTask.dueDate },
        ...prev,
      ])
      setNewTaskTitle("")
      setNewTaskPriority("medium")
      setAddTaskOpen(false)
      toast("Task added", "success")
    } catch {
      toast("Something went wrong", "error")
    } finally {
      setAddingTask(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-8">
        <Skeleton className="h-4 w-24 mb-6" />
        <div className="flex items-start gap-4">
          <Skeleton className="h-14 w-14 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="mt-6 flex items-center gap-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-2 w-40" />
        </div>
        <div className="mt-8 space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-8">
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-6">
          <ArrowLeft className="h-4 w-4" />
          Projects
        </Link>
        <EmptyState
          icon={<AlertCircle className="h-6 w-6" />}
          title="Project not found"
          description="This project may have been deleted."
          action={{ label: "Back to Projects", onClick: () => {} }}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <Link href="/projects" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-6">
        <ArrowLeft className="h-4 w-4" />
        Projects
      </Link>

      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-2xl">
            {project.emoji || "📁"}
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">{project.name}</h1>
            <p className="mt-1 text-sm text-gray-500 max-w-lg">{project.description || "No description"}</p>
          </div>
        </div>
        <Button variant="outline" size="sm">
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </Button>
      </div>

      <div className="mt-6 flex items-center gap-6">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span className="font-medium text-gray-900">{tasks.length}</span> total tasks
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span className="font-medium text-gray-900">{completedCount}</span> completed
        </div>
        <div className="flex-1 max-w-xs">
          <Progress value={progress} />
        </div>
        <span className="text-sm font-medium text-gray-900">{progress}%</span>
      </div>

      <div className="mt-8">
        <Tabs defaultValue="list">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="list">List</TabsTrigger>
              <TabsTrigger value="board">Board</TabsTrigger>
              <TabsTrigger value="calendar">Calendar</TabsTrigger>
            </TabsList>
            <Dialog open={addTaskOpen} onOpenChange={setAddTaskOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Add Task
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Task</DialogTitle>
                  <DialogDescription>Create a new task in this project.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <Input
                    placeholder="Task title"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addTask()}
                  />
                  <Select value={newTaskPriority} onValueChange={(v) => setNewTaskPriority(v as Priority)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="urgent">🔴 Urgent</SelectItem>
                      <SelectItem value="high">🟠 High</SelectItem>
                      <SelectItem value="medium">🟡 Medium</SelectItem>
                      <SelectItem value="low">🔵 Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setAddTaskOpen(false)}>Cancel</Button>
                  <Button onClick={addTask} disabled={!newTaskTitle.trim() || addingTask} loading={addingTask}>Add</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <TabsContent value="list" className="mt-4">
            {tasks.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6" />}
                title="No tasks yet"
                description="Add your first task to this project."
                action={{ label: "Add Task", onClick: () => setAddTaskOpen(true) }}
              />
            ) : (
              <div className="space-y-1">
                <AnimatePresence>
                  {tasks.map((task, index) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ delay: index * 0.02 }}
                    >
                      <Card variant="hover" className="group">
                        <CardContent className="flex items-center gap-3 py-3">
                          <button onClick={() => toggleTask(task.id, task.status)} className="shrink-0">
                            {task.status === "done" ? (
                              <CheckCircle2 className="h-5 w-5 text-green-500" />
                            ) : (
                              <Circle className="h-5 w-5 text-gray-300 hover:text-gray-500 transition-colors" />
                            )}
                          </button>
                          <Link href={`/tasks/${task.id}`} className={cn("flex-1 text-sm", task.status === "done" && "line-through text-gray-400")}>
                            {task.title}
                          </Link>
                          <Badge className={cn("text-[10px] px-2", statusConfig[task.status]?.color || statusConfig.todo.color)}>
                            {statusConfig[task.status]?.label || task.status}
                          </Badge>
                          {priorityConfig[task.priority]?.icon}
                          {task.dueDate && (
                            <span className="text-xs text-gray-400 shrink-0">{formatDate(task.dueDate)}</span>
                          )}
                          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </TabsContent>

          <TabsContent value="board" className="mt-4">
            <div className="grid grid-cols-3 gap-4">
              {(Object.entries(statusConfig) as [string, { label: string; color: string }][]).map(([status, config]) => {
                if (status === "cancelled") return null
                const statusTasks = tasks.filter((t) => t.status === status)
                return (
                  <div key={status} className="space-y-3">
                    <div className="flex items-center gap-2 px-1">
                      <div className={cn("h-2 w-2 rounded-full", status === "todo" ? "bg-gray-400" : status === "in_progress" ? "bg-blue-500" : "bg-green-500")} />
                      <span className="text-xs font-medium text-gray-600">{config.label}</span>
                      <span className="text-xs text-gray-400">{statusTasks.length}</span>
                    </div>
                    <div className="space-y-2">
                      {statusTasks.map((task) => (
                        <motion.div key={task.id} layout>
                          <Card variant="hover" className="p-3 cursor-pointer">
                            <Link href={`/tasks/${task.id}`}>
                              <p className="text-sm font-medium text-gray-900">{task.title}</p>
                              <div className="mt-2 flex items-center gap-2">
                                <span className="ml-auto">{priorityConfig[task.priority]?.icon}</span>
                              </div>
                            </Link>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </TabsContent>

          <TabsContent value="calendar" className="mt-4">
            <div className="flex items-center justify-center py-12 text-sm text-gray-400">
              Calendar view coming soon
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
