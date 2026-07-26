'use client'

import { useState, useMemo, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Plus, Search, ListFilter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState } from '@/components/ui/empty-state'
import { TaskRow, type TaskRowTask } from '@/components/tasks/task-row'
import { CreateTaskDialog } from '@/components/tasks/create-task-dialog'
import { TaskDetailPanel } from '@/components/tasks/task-detail-panel'
import { useToast } from '@/components/ui/toast'

type StatusFilter = 'all' | 'todo' | 'in_progress' | 'done'
type PriorityFilter = 'all' | 'urgent' | 'high' | 'medium' | 'low' | 'none'

function TaskListSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3">
          <Skeleton className="h-4 w-4 rounded" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
      ))}
    </div>
  )
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskRowTask[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<TaskRowTask | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    let cancelled = false
    fetch('/api/tasks')
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return
        if (Array.isArray(data)) {
          setTasks(
            data.map((t: Record<string, unknown>) => ({
              id: t.id as string,
              title: t.title as string,
              status: t.status as TaskRowTask['status'],
              priority: t.priority as TaskRowTask['priority'],
              dueDate: t.dueDate as string | null,
              projectName: (t.projectName as string | null) || null,
            }))
          )
        }
      })
      .catch(() => {
        if (!cancelled) setTasks([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    const handler = () => {
      fetch('/api/tasks')
        .then((r) => r.json())
        .then((data) => {
          if (cancelled) return
          if (Array.isArray(data)) {
            setTasks(
              data.map((t: Record<string, unknown>) => ({
                id: t.id as string,
                title: t.title as string,
                status: t.status as TaskRowTask['status'],
                priority: t.priority as TaskRowTask['priority'],
                dueDate: t.dueDate as string | null,
                projectName: (t.projectName as string | null) || null,
              }))
            )
          }
        })
        .catch(() => {})
    }
    window.addEventListener('task-created', handler)
    return () => {
      cancelled = true
      window.removeEventListener('task-created', handler)
    }
  }, [])

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
      if (search && !task.title.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [tasks, statusFilter, priorityFilter, search])

  async function handleToggleStatus(task: TaskRowTask) {
    const newStatus = task.status === 'done' ? 'todo' : 'done'
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t))
    )
    try {
      await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
    } catch {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t))
      )
    }
    toast(newStatus === 'done' ? 'Task completed' : 'Task reopened', 'success')
  }

  function handleEdit(task: TaskRowTask) {
    setSelectedTask(task)
  }

  async function handleDelete(task: TaskRowTask) {
    setTasks((prev) => prev.filter((t) => t.id !== task.id))
    try {
      await fetch(`/api/tasks/${task.id}`, { method: 'DELETE' })
    } catch {
      const res = await fetch('/api/tasks')
      const data = await res.json()
      if (Array.isArray(data)) {
        setTasks(
          data.map((t: Record<string, unknown>) => ({
            id: t.id as string,
            title: t.title as string,
            status: t.status as TaskRowTask['status'],
            priority: t.priority as TaskRowTask['priority'],
            dueDate: t.dueDate as string | null,
            projectName: (t.projectName as string | null) || null,
          }))
        )
      }
    }
    toast('Task deleted', 'default')
  }

  const statusCounts = useMemo(() => {
    const counts = { todo: 0, in_progress: 0, done: 0, all: tasks.length }
    tasks.forEach((t) => {
      if (t.status in counts) counts[t.status as keyof typeof counts]++
    })
    return counts
  }, [tasks])

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Tasks</h1>
          <p className="mt-1 text-sm text-gray-500">
            {tasks.length} task{tasks.length !== 1 ? 's' : ''} total
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2">
          <Select
            value={statusFilter}
            onValueChange={(val) => setStatusFilter(val as StatusFilter)}
          >
            <SelectTrigger className="w-[140px]">
              <ListFilter className="mr-1.5 h-3.5 w-3.5 text-gray-400" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                All ({statusCounts.all})
              </SelectItem>
              <SelectItem value="todo">
                To Do ({statusCounts.todo})
              </SelectItem>
              <SelectItem value="in_progress">
                In Progress ({statusCounts.in_progress})
              </SelectItem>
              <SelectItem value="done">
                Done ({statusCounts.done})
              </SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={priorityFilter}
            onValueChange={(val) => setPriorityFilter(val as PriorityFilter)}
          >
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="none">None</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {(statusFilter !== 'all' || priorityFilter !== 'all' || search) && (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs text-gray-400">Active filters:</span>
          {statusFilter !== 'all' && (
            <Badge variant="secondary" className="cursor-pointer" onClick={() => setStatusFilter('all')}>
              {statusFilter === 'in_progress' ? 'In Progress' : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)} ×
            </Badge>
          )}
          {priorityFilter !== 'all' && (
            <Badge variant="secondary" className="cursor-pointer" onClick={() => setPriorityFilter('all')}>
              {priorityFilter.charAt(0).toUpperCase() + priorityFilter.slice(1)} ×
            </Badge>
          )}
          {search && (
            <Badge variant="secondary" className="cursor-pointer" onClick={() => setSearch('')}>
              &quot;{search}&quot; ×
            </Badge>
          )}
        </div>
      )}

      <div className="mt-4 space-y-2">
        {loading ? (
          <TaskListSkeleton />
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredTasks.length === 0 ? (
              <EmptyState
                key="empty"
                icon={<ListFilter className="h-6 w-6" />}
                title="No tasks found"
                description={
                  tasks.length === 0
                    ? 'Create your first task to get started.'
                    : 'Try adjusting your filters.'
                }
                action={
                  tasks.length === 0
                    ? { label: 'Add Task', onClick: () => setCreateOpen(true) }
                    : undefined
                }
              />
            ) : (
              filteredTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggleStatus={handleToggleStatus}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))
            )}
          </AnimatePresence>
        )}
      </div>

      <CreateTaskDialog open={createOpen} onOpenChange={setCreateOpen} />

      {selectedTask && (
        <TaskDetailPanel
          task={{
            id: selectedTask.id,
            title: selectedTask.title,
            status: selectedTask.status,
            priority: selectedTask.priority,
            description: '',
            dueDate: selectedTask.dueDate,
            projectName: selectedTask.projectName,
            subtasks: [],
            labels: [],
            comments: [],
            createdAt: '',
            updatedAt: '',
          }}
          onClose={() => setSelectedTask(null)}
        />
      )}
    </div>
  )
}
