'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { X, Plus, Trash2, Send, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useToast } from '@/components/ui/toast'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export interface TaskDetail {
  id: string
  title: string
  description: string
  status: 'todo' | 'in_progress' | 'done' | 'cancelled'
  priority: 'urgent' | 'high' | 'medium' | 'low' | 'none'
  dueDate: string | null
  projectName: string | null
  subtasks: { id: string; title: string; completed: boolean }[]
  labels: string[]
  comments: { id: string; author: string; content: string; time: string }[]
  createdAt: string
  updatedAt: string
}

interface TaskDetailPanelProps {
  task: TaskDetail
  onClose: () => void
  onDeleted?: () => void
}

function formatDate(dateStr: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMins = Math.floor((now.getTime() - date.getTime()) / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Yesterday'
  return `${diffDays} days ago`
}

export function TaskDetailPanel({
  task: initialTask,
  onClose,
  onDeleted,
}: TaskDetailPanelProps) {
  const { toast } = useToast()
  const [task, setTask] = useState(initialTask)
  const [newSubtask, setNewSubtask] = useState('')
  const [newComment, setNewComment] = useState('')
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleValue, setTitleValue] = useState(task.title)
  const [descValue, setDescValue] = useState(task.description)
  const [deleting, setDeleting] = useState(false)

  const taskId = task.id

  // When opened from the dashboard/tasks list, subtasks & comments are empty —
  // load the real data from the API so the panel shows persisted content.
  useEffect(() => {
    if (initialTask.subtasks.length > 0 || initialTask.comments.length > 0) return
    let cancelled = false
    Promise.all([
      fetch(`/api/tasks/${taskId}/subtasks`),
      fetch(`/api/tasks/${taskId}/comments`),
    ])
      .then(async ([subtaskRes, commentRes]) => {
        if (cancelled) return
        if (subtaskRes.ok) {
          const subs = await subtaskRes.json()
          if (Array.isArray(subs) && subs.length > 0) {
            setTask((prev) => ({
              ...prev,
              subtasks: subs.map((s: Record<string, unknown>) => ({
                id: s.id as string,
                title: s.title as string,
                completed: s.status === 'done',
              })),
            }))
          }
        }
        if (commentRes.ok) {
          const comments = await commentRes.json()
          if (Array.isArray(comments) && comments.length > 0) {
            setTask((prev) => ({
              ...prev,
              comments: comments.map((c: Record<string, unknown>) => ({
                id: c.id as string,
                author: (c.authorName as string) || (c.authorEmail as string) || 'You',
                content: c.content as string,
                time: formatTimeAgo(c.createdAt as string),
              })),
            }))
          }
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [taskId, initialTask.subtasks.length, initialTask.comments.length])

  async function patchTask(updates: Record<string, unknown>) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })
      if (res.ok) {
        const updated = await res.json()
        setTask((prev) => ({ ...prev, ...updated }))
        return true
      }
    } catch {
      // network error — leave state as-is
    }
    return false
  }

  function handleSaveTitle() {
    setEditingTitle(false)
    if (titleValue.trim() && titleValue.trim() !== task.title) {
      patchTask({ title: titleValue.trim() })
    } else {
      setTitleValue(task.title)
    }
  }

  function handleSaveDescription() {
    if (descValue !== (task.description || '')) {
      patchTask({ description: descValue || null })
    }
  }

  function handleStatusChange(val: string) {
    const status = val as TaskDetail['status']
    setTask((prev) => ({ ...prev, status }))
    patchTask({ status })
  }

  function handlePriorityChange(val: string) {
    const priority = val as TaskDetail['priority']
    setTask((prev) => ({ ...prev, priority }))
    patchTask({ priority })
  }

  function handleDueDateChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value
    setTask((prev) => ({ ...prev, dueDate: value || null }))
    patchTask({ dueDate: value || null })
  }

  async function toggleSubtask(id: string) {
    const sub = task.subtasks.find((s) => s.id === id)
    if (!sub) return
    const newCompleted = !sub.completed
    setTask((prev) => ({
      ...prev,
      subtasks: prev.subtasks.map((st) =>
        st.id === id ? { ...st, completed: newCompleted } : st
      ),
    }))
    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newCompleted ? 'done' : 'todo' }),
      })
      if (!res.ok) {
        setTask((prev) => ({
          ...prev,
          subtasks: prev.subtasks.map((st) =>
            st.id === id ? { ...st, completed: sub.completed } : st
          ),
        }))
      }
    } catch {
      setTask((prev) => ({
        ...prev,
        subtasks: prev.subtasks.map((st) =>
          st.id === id ? { ...st, completed: sub.completed } : st
        ),
      }))
    }
  }

  async function addSubtask() {
    if (!newSubtask.trim()) return
    const title = newSubtask.trim()
    setNewSubtask('')
    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      })
      if (!res.ok) throw new Error('Failed')
      const created = await res.json()
      setTask((prev) => ({
        ...prev,
        subtasks: [
          ...prev.subtasks,
          { id: created.id, title: created.title, completed: created.status === 'done' },
        ],
      }))
    } catch {
      toast('Failed to add subtask', 'error')
    }
  }

  async function removeSubtask(id: string) {
    const removed = task.subtasks.filter((s) => s.id === id)
    setTask((prev) => ({
      ...prev,
      subtasks: prev.subtasks.filter((st) => st.id !== id),
    }))
    try {
      const res = await fetch(`/api/tasks/${taskId}/subtasks/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
    } catch {
      setTask((prev) => ({ ...prev, subtasks: [...prev.subtasks, ...removed] }))
      toast('Failed to delete subtask', 'error')
    }
  }

  async function addComment() {
    if (!newComment.trim()) return
    const content = newComment.trim()
    setNewComment('')
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      if (!res.ok) throw new Error('Failed')
      const created = await res.json()
      setTask((prev) => ({
        ...prev,
        comments: [
          {
            id: created.id,
            author: (created.authorName as string) || (created.authorEmail as string) || 'You',
            content: created.content,
            time: 'Just now',
          },
          ...prev.comments,
        ],
      }))
    } catch {
      toast('Failed to add comment', 'error')
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
      toast('Task deleted', 'default')
      onDeleted?.()
      onClose()
    } catch {
      toast('Failed to delete task', 'error')
      setDeleting(false)
    }
  }

  const completedSubtasks = task.subtasks.filter((s) => s.completed).length
  const totalSubtasks = task.subtasks.length

  return (
    <>
      <motion.div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      <motion.div
        className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-lg flex-col border-l border-border bg-background shadow-2xl"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <p className="text-xs text-muted-foreground">Task Details</p>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ScrollArea className="flex-1">
          <div className="space-y-6 p-6">
            <div>
              {editingTitle ? (
                <Input
                  value={titleValue}
                  onChange={(e) => setTitleValue(e.target.value)}
                  onBlur={handleSaveTitle}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                  className="text-lg font-semibold"
                  autoFocus
                />
              ) : (
                <h2
                  className="cursor-pointer text-lg font-semibold text-foreground hover:text-muted-foreground"
                  onClick={() => setEditingTitle(true)}
                >
                  {task.title}
                </h2>
              )}
              {task.projectName && (
                <Badge variant="secondary" className="mt-2">
                  {task.projectName}
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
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
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Due Date</label>
              <Input
                type="date"
                value={task.dueDate ? task.dueDate.slice(0, 10) : ''}
                onChange={handleDueDateChange}
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Description</label>
              <Textarea
                value={descValue}
                onChange={(e) => setDescValue(e.target.value)}
                onBlur={handleSaveDescription}
                placeholder="Add a description..."
                rows={4}
                className="resize-none text-sm"
              />
            </div>

            {task.labels.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Labels</label>
                <div className="flex flex-wrap gap-1.5">
                  {task.labels.map((label) => (
                    <Badge key={label} variant="outline">
                      {label}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">
                  Subtasks
                  {totalSubtasks > 0 && (
                    <span className="ml-1.5 text-muted-foreground">
                      {completedSubtasks}/{totalSubtasks}
                    </span>
                  )}
                </label>
              </div>

              <div className="space-y-1.5">
                {task.subtasks.map((subtask) => (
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
                        'flex-1 text-sm',
                        subtask.completed && 'text-muted-foreground line-through'
                      )}
                    >
                      {subtask.title}
                    </span>
                    <button
                      onClick={() => removeSubtask(subtask.id)}
                      className="rounded p-0.5 text-muted-foreground opacity-0 transition-all hover:text-destructive group-hover:opacity-100"
                      aria-label={`Remove subtask "${subtask.title}"`}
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
                  className="h-8 text-sm"
                />
                <Button size="sm" onClick={addSubtask} disabled={!newSubtask.trim()}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <label className="text-xs font-medium text-muted-foreground">
                Comments ({task.comments.length})
              </label>

              <div className="space-y-3">
                {task.comments.map((comment) => (
                  <div key={comment.id} className="rounded-lg bg-accent p-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{comment.author}</span>
                      <span className="text-xs text-muted-foreground">{comment.time}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{comment.content}</p>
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
                <Button
                  size="sm"
                  onClick={addComment}
                  disabled={!newComment.trim()}
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <Separator />

            <div className="space-y-1 text-xs text-muted-foreground">
              <p>Created: {formatDate(task.createdAt)}</p>
              <p>Updated: {formatDate(task.updatedAt)}</p>
            </div>
          </div>
        </ScrollArea>

        <div className="border-t border-border px-6 py-3">
          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            onClick={handleDelete}
            loading={deleting}
          >
            {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Delete Task
          </Button>
        </div>
      </motion.div>
    </>
  )
}
