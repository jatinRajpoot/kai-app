"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { ArrowLeft, Plus, Trash2, Send } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useToast } from "@/components/ui/toast"

type TaskStatus = "todo" | "in_progress" | "done" | "cancelled"
type TaskPriority = "urgent" | "high" | "medium" | "low" | "none"

export interface TaskDetailData {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  projectId: string | null
  createdAt: string
  updatedAt: string
}

interface Subtask {
  id: string
  title: string
  completed: boolean
}

interface Comment {
  id: string
  author: string
  content: string
  time: string
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMins = Math.floor((now.getTime() - date.getTime()) / 60000)
  if (diffMins < 1) return "Just now"
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return "Yesterday"
  return `${diffDays} days ago`
}

export function TaskDetailContent({
  taskId,
  initialTask,
  initialSubtasks,
  initialComments,
}: {
  taskId: string
  initialTask: TaskDetailData
  initialSubtasks: Subtask[]
  initialComments: Comment[]
}) {
  const router = useRouter()
  const { toast } = useToast()

  const [task, setTask] = useState<TaskDetailData>(initialTask)
  const [titleValue, setTitleValue] = useState(initialTask.title)
  const [descValue, setDescValue] = useState(initialTask.description || "")
  const [editingTitle, setEditingTitle] = useState(false)
  const [subtasks, setSubtasks] = useState<Subtask[]>(initialSubtasks)
  const [newSubtask, setNewSubtask] = useState("")
  const [comments, setComments] = useState<Comment[]>(initialComments)
  const [newComment, setNewComment] = useState("")

  async function patchTask(updates: Record<string, unknown>) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      })
      if (res.ok) {
        const updated = await res.json()
        setTask((prev) => ({ ...prev, ...updated }))
        return true
      }
    } catch {
      // ignore
    }
    return false
  }

  function handleSaveTitle() {
    setEditingTitle(false)
    if (titleValue.trim() && titleValue !== task?.title) {
      patchTask({ title: titleValue.trim() })
    }
  }

  function handleSaveDescription() {
    if (descValue !== (task?.description || "")) {
      patchTask({ description: descValue || null })
    }
  }

  function handleStatusChange(val: string) {
    const newStatus = val as TaskStatus
    setTask((prev) => (prev ? { ...prev, status: newStatus } : prev))
    patchTask({ status: newStatus })
  }

  function handlePriorityChange(val: string) {
    const newPriority = val as TaskPriority
    setTask((prev) => (prev ? { ...prev, priority: newPriority } : prev))
    patchTask({ priority: newPriority })
  }

  function handleDueDateChange(e: React.ChangeEvent<HTMLInputElement>) {
    const newDate = e.target.value
    setTask((prev) => (prev ? { ...prev, dueDate: newDate || null } : prev))
    patchTask({ dueDate: newDate || null })
  }

  async function toggleSubtask(id: string) {
    const sub = subtasks.find((s) => s.id === id)
    if (!sub) return
    const newCompleted = !sub.completed
    const newStatus = newCompleted ? "done" : "todo"
    setSubtasks((prev) =>
      prev.map((st) => (st.id === id ? { ...st, completed: newCompleted } : st))
    )
    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) {
        setSubtasks((prev) =>
          prev.map((st) => (st.id === id ? { ...st, completed: sub.completed } : st))
        )
      }
    } catch {
      setSubtasks((prev) =>
        prev.map((st) => (st.id === id ? { ...st, completed: sub.completed } : st))
      )
    }
  }

  async function addSubtask() {
    if (!newSubtask.trim()) return
    const title = newSubtask.trim()
    setNewSubtask("")
    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      })
      if (!res.ok) throw new Error("Failed")
      const created = await res.json()
      setSubtasks((prev) => [
        ...prev,
        { id: created.id, title: created.title, completed: created.status === "done" },
      ])
    } catch {
      toast("Failed to add subtask", "error")
    }
  }

  async function removeSubtask(id: string) {
    const removed = subtasks.filter((s) => s.id === id)
    setSubtasks((prev) => prev.filter((st) => st.id !== id))
    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed")
    } catch {
      setSubtasks((prev) => [...prev, ...removed])
      toast("Failed to delete subtask", "error")
    }
  }

  async function addComment() {
    if (!newComment.trim()) return
    const content = newComment.trim()
    setNewComment("")
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      })
      if (!res.ok) throw new Error("Failed")
      const created = await res.json()
      setComments((prev) => [
        {
          id: created.id,
          author: created.authorName || created.authorEmail || "You",
          content: created.content,
          time: "Just now",
        },
        ...prev,
      ])
    } catch {
      toast("Failed to add comment", "error")
    }
  }

  async function handleDelete() {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed")
      toast("Task deleted", "default")
      router.push("/tasks")
    } catch {
      toast("Failed to delete task", "error")
    }
  }

  const completedSubtasks = subtasks.filter((s) => s.completed).length
  const totalSubtasks = subtasks.length

  return (
    <motion.div
      className="mx-auto w-full max-w-3xl px-6 py-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Link
        href="/tasks"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Tasks
      </Link>

      <div className="mt-2 space-y-6">
        <div>
          {editingTitle ? (
            <input
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              onBlur={handleSaveTitle}
              onKeyDown={(e) => e.key === "Enter" && handleSaveTitle()}
              className="w-full text-2xl font-bold text-foreground outline-none border-b-2 border-foreground pb-1"
              autoFocus
            />
          ) : (
            <h1
              className="cursor-pointer text-2xl font-bold text-foreground hover:text-muted-foreground"
              onClick={() => setEditingTitle(true)}
            >
              {task.title}
            </h1>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Status</label>
            <Select value={task.status} onValueChange={handleStatusChange}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todo">To Do</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Done</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Priority</label>
            <Select value={task.priority} onValueChange={handlePriorityChange}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="none">None</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Due Date</label>
            <Input
              type="date"
              value={task.dueDate ? task.dueDate.slice(0, 10) : ""}
              onChange={handleDueDateChange}
              className="h-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Description</label>
          <Textarea
            value={descValue}
            onChange={(e) => setDescValue(e.target.value)}
            onBlur={handleSaveDescription}
            placeholder="Add a description..."
            rows={5}
            className="resize-none text-sm"
          />
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-foreground">
              Subtasks
              {totalSubtasks > 0 && (
                <span className="ml-2 text-xs text-muted-foreground">
                  {completedSubtasks}/{totalSubtasks}
                </span>
              )}
            </label>
          </div>

          <div className="space-y-1">
            {subtasks.map((subtask) => (
              <div
                key={subtask.id}
                className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-accent"
              >
                <Checkbox
                  checked={subtask.completed}
                  onCheckedChange={() => toggleSubtask(subtask.id)}
                />
                <span
                  className={cn(
                    "flex-1 text-sm",
                    subtask.completed && "text-muted-foreground line-through"
                  )}
                >
                  {subtask.title}
                </span>
                <button
                  onClick={() => removeSubtask(subtask.id)}
                  className="rounded p-0.5 text-gray-300 opacity-0 transition-all hover:text-red-500 group-hover:opacity-100"
                  aria-label={`Remove "${subtask.title}"`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Add a subtask..."
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSubtask()}
              className="h-9 text-sm"
            />
            <Button size="sm" onClick={addSubtask} disabled={!newSubtask.trim()}>
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <label className="text-sm font-medium text-foreground">
            Comments ({comments.length})
          </label>

          <div className="space-y-3">
            {comments.map((comment) => (
              <div key={comment.id} className="rounded-lg bg-accent p-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{comment.author}</span>
                  <span className="text-xs text-muted-foreground">{formatTimeAgo(comment.time)}</span>
                </div>
                <p className="mt-1.5 text-sm text-muted-foreground">{comment.content}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addComment()}
              className="h-9 text-sm"
            />
            <Button size="sm" onClick={addComment} disabled={!newComment.trim()}>
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <Separator />

        <div className="flex items-center justify-between">
          <div className="space-y-0.5 text-xs text-muted-foreground">
            <p>Created: {new Date(task.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
            <p>Updated: {new Date(task.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
          </div>
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>
    </motion.div>
  )
}
