'use client'

import { useState, useEffect, use } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Plus, Trash2, Send } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useToast } from '@/components/ui/toast'

type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled'
type TaskPriority = 'urgent' | 'high' | 'medium' | 'low' | 'none'

interface TaskData {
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

export default function TaskDetailPage(props: { params: Promise<{ taskId: string }> }) {
  const params = use(props.params)
  const taskId = params.taskId
  const router = useRouter()
  const { toast } = useToast()

  const [task, setTask] = useState<TaskData | null>(null)
  const [loading, setLoading] = useState(true)
  const [titleValue, setTitleValue] = useState('')
  const [descValue, setDescValue] = useState('')
  const [editingTitle, setEditingTitle] = useState(false)
  const [subtasks, setSubtasks] = useState<Subtask[]>([])
  const [newSubtask, setNewSubtask] = useState('')
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')

  useEffect(() => {
    let cancelled = false
    fetch(`/api/tasks/${taskId}`)
      .then((res) => {
        if (!res.ok) {
          router.push('/tasks')
          return null
        }
        return res.json()
      })
      .then((data) => {
        if (!cancelled && data) {
          setTask(data)
          setTitleValue(data.title || '')
          setDescValue(data.description || '')
        }
      })
      .catch(() => {
        if (!cancelled) router.push('/tasks')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [taskId, router])

  async function patchTask(updates: Record<string, unknown>) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      if (res.ok) {
        const updated = await res.json()
        setTask(updated)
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
    if (descValue !== (task?.description || '')) {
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
    const isoDate = newDate ? new Date(newDate).toISOString() : null
    setTask((prev) => (prev ? { ...prev, dueDate: isoDate } : prev))
    patchTask({ dueDate: isoDate })
  }

  function toggleSubtask(id: string) {
    setSubtasks((prev) =>
      prev.map((st) => (st.id === id ? { ...st, completed: !st.completed } : st))
    )
  }

  function addSubtask() {
    if (!newSubtask.trim()) return
    setSubtasks((prev) => [
      ...prev,
      { id: `new-${Date.now()}`, title: newSubtask.trim(), completed: false },
    ])
    setNewSubtask('')
  }

  function removeSubtask(id: string) {
    setSubtasks((prev) => prev.filter((st) => st.id !== id))
  }

  function addComment() {
    if (!newComment.trim()) return
    setComments((prev) => [
      ...prev,
      { id: `c-${Date.now()}`, author: 'You', content: newComment.trim(), time: 'Just now' },
    ])
    setNewComment('')
  }

  async function handleDelete() {
    try {
      await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' })
      toast('Task deleted', 'default')
      router.push('/tasks')
    } catch {
      toast('Failed to delete task', 'error')
    }
  }

  const completedSubtasks = subtasks.filter((s) => s.completed).length
  const totalSubtasks = subtasks.length

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <Skeleton className="h-4 w-24 mb-6" />
        <div className="space-y-6">
          <Skeleton className="h-9 w-3/4" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-8 w-32" />
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!task) return null

  return (
    <motion.div
      className="mx-auto w-full max-w-3xl px-6 py-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Link
        href="/tasks"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-900"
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
              onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
              className="w-full text-2xl font-bold text-gray-900 outline-none border-b-2 border-black pb-1"
              autoFocus
            />
          ) : (
            <h1
              className="cursor-pointer text-2xl font-bold text-gray-900 hover:text-gray-600"
              onClick={() => setEditingTitle(true)}
            >
              {task.title}
            </h1>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-500">Status</label>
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
            <label className="text-xs font-medium text-gray-500">Priority</label>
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
            <label className="text-xs font-medium text-gray-500">Due Date</label>
            <Input
              type="date"
              value={task.dueDate ? task.dueDate.split('T')[0] : ''}
              onChange={handleDueDateChange}
              className="h-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-gray-500">Description</label>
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
            <label className="text-sm font-medium text-gray-700">
              Subtasks
              {totalSubtasks > 0 && (
                <span className="ml-2 text-xs text-gray-400">
                  {completedSubtasks}/{totalSubtasks}
                </span>
              )}
            </label>
          </div>

          <div className="space-y-1">
            {subtasks.map((subtask) => (
              <div
                key={subtask.id}
                className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-gray-50"
              >
                <Checkbox
                  checked={subtask.completed}
                  onCheckedChange={() => toggleSubtask(subtask.id)}
                />
                <span
                  className={cn(
                    'flex-1 text-sm',
                    subtask.completed && 'text-gray-400 line-through'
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
              onKeyDown={(e) => e.key === 'Enter' && addSubtask()}
              className="h-9 text-sm"
            />
            <Button size="sm" onClick={addSubtask} disabled={!newSubtask.trim()}>
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <label className="text-sm font-medium text-gray-700">
            Comments ({comments.length})
          </label>

          <div className="space-y-3">
            {comments.map((comment) => (
              <div key={comment.id} className="rounded-lg bg-gray-50 p-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-900">{comment.author}</span>
                  <span className="text-xs text-gray-400">{comment.time}</span>
                </div>
                <p className="mt-1.5 text-sm text-gray-600">{comment.content}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addComment()}
              className="h-9 text-sm"
            />
            <Button size="sm" onClick={addComment} disabled={!newComment.trim()}>
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <Separator />

        <div className="flex items-center justify-between">
          <div className="space-y-0.5 text-xs text-gray-400">
            <p>Created: {new Date(task.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
            <p>Updated: {new Date(task.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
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
