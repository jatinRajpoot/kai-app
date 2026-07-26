'use client'

import { motion } from 'framer-motion'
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
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow'

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function isOverdue(dateStr: string): boolean {
  return new Date(dateStr) < new Date(new Date().toDateString())
}

function priorityBadgeClass(priority: TaskRowTask['priority']): string {
  switch (priority) {
    case 'urgent':
      return 'bg-red-50 text-red-700 border-red-200'
    case 'high':
      return 'bg-orange-50 text-orange-700 border-orange-200'
    case 'medium':
      return 'bg-yellow-50 text-yellow-700 border-yellow-200'
    case 'low':
      return 'bg-blue-50 text-blue-700 border-blue-200'
    default:
      return 'bg-gray-50 text-gray-600 border-gray-200'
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

export function TaskRow({ task, onToggleStatus, onEdit, onDelete }: TaskRowProps) {
  const isDone = task.status === 'done'
  const overdue = task.dueDate && !isDone && isOverdue(task.dueDate)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, transition: { duration: 0.2 } }}
      transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={cn(
        'group flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 transition-all hover:shadow-sm',
        isDone && 'bg-gray-50/50 opacity-60'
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
            'truncate text-sm font-medium text-gray-900 transition-all',
            isDone && 'text-gray-400 line-through'
          )}
        >
          {task.title}
        </p>
        {task.projectName && (
          <p className="mt-0.5 text-xs text-gray-400">{task.projectName}</p>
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
            overdue ? 'font-medium text-red-500' : 'text-gray-400'
          )}
        >
          {formatDate(task.dueDate)}
        </span>
      )}

      <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          onClick={() => onEdit(task)}
          className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          aria-label="Edit task"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onDelete(task)}
          className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500"
          aria-label="Delete task"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  )
}
