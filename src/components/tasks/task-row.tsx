'use client'

import { memo } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type TaskRowTask = {
  id: string
  title: string
  status: 'todo' | 'in_progress' | 'done' | 'cancelled'
  priority: 'urgent' | 'high' | 'medium' | 'low' | 'none'
  dueDate: string | null
  projectName: string | null
}

interface TaskRowProps {
  task: TaskRowTask
  onToggleStatus: (task: TaskRowTask) => void
  onEdit: (task: TaskRowTask) => void
  onDelete: (task: TaskRowTask) => void
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return dateStr
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow'

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function isOverdue(dateStr: string): boolean {
  // dateStr is YYYY-MM-DD; compare as a local date so "today" is not overdue.
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const now = new Date()
    const todayKey = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-')
    return dateStr < todayKey
  }
  return new Date(dateStr) < new Date(new Date().toDateString())
}

function priorityBadgeClass(priority: TaskRowTask['priority']): string {
  switch (priority) {
    case 'urgent':
      return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30'
    case 'high':
      return 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/30'
    case 'medium':
      return 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30'
    case 'low':
      return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30'
    default:
      return 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-muted dark:text-muted-foreground dark:border-border'
  }
}

function statusLabel(status: TaskRowTask['status']): string {
  switch (status) {
    case 'todo':
      return 'To Do'
    case 'in_progress':
      return 'In Progress'
    case 'done':
      return 'Done'
    case 'cancelled':
      return 'Cancelled'
  }
}

function statusBadgeVariant(status: TaskRowTask['status']) {
  switch (status) {
    case 'done':
      return 'success' as const
    case 'in_progress':
      return 'warning' as const
    default:
      return 'secondary' as const
  }
}

export const TaskRow = memo(function TaskRow({
  task,
  onToggleStatus,
  onEdit,
  onDelete,
}: TaskRowProps) {
  const isDone = task.status === 'done'
  const overdue = Boolean(task.dueDate && !isDone && isOverdue(task.dueDate))

  return (
    <div
      className={cn(
        'group flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-shadow hover:shadow-sm',
        isDone && 'bg-muted/40 opacity-60'
      )}
    >
      <Checkbox
        checked={isDone}
        onCheckedChange={() => onToggleStatus(task)}
        aria-label={`Mark "${task.title}" as ${isDone ? 'incomplete' : 'complete'}`}
      />

      <div className="flex-1 min-w-0">
        <p
          className={cn(
            'truncate text-sm font-medium text-foreground',
            isDone && 'text-muted-foreground line-through'
          )}
        >
          {task.title}
        </p>
        {task.projectName && (
          <p className="mt-0.5 text-xs text-muted-foreground">{task.projectName}</p>
        )}
      </div>

      <Badge variant={statusBadgeVariant(task.status)} className="shrink-0 text-[11px]">
        {statusLabel(task.status)}
      </Badge>

      <Badge className={cn('shrink-0 border text-[11px]', priorityBadgeClass(task.priority))}>
        {task.priority}
      </Badge>

      {task.dueDate && (
        <span
          className={cn(
            'shrink-0 text-xs',
            overdue ? 'font-medium text-red-500' : 'text-muted-foreground'
          )}
        >
          {formatDate(task.dueDate)}
        </span>
      )}

      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          onClick={() => onEdit(task)}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="Edit task"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onDelete(task)}
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
          aria-label="Delete task"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
})
