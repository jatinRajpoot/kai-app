'use client'

import { useState, useMemo, useEffect, useCallback } from 'react'
import { Plus, Search, ListFilter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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

function mapApiTask(t: Record<string, unknown>): TaskRowTask {
  return {
    id: t.id as string,
    title: t.title as string,
    status: t.status as TaskRowTask['status'],
    priority: t.priority as TaskRowTask['priority'],
    dueDate: t.dueDate as string | null,
    projectName: (t.projectName as string | null) || null,
  }
}

export function TasksContent({ initialTasks }: { initialTasks: TaskRowTask[] }) {
  const [tasks, setTasks] = useState<TaskRowTask[]>(initialTasks)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all')
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState<TaskRowTask | null>(null)
  const { toast } = useToast()

  const refreshTasks = useCallback(() => {
    fetch('/api/tasks')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setTasks(data.map(mapApiTask))
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    setTasks(initialTasks)
  }, [initialTasks])

  useEffect(() => {
    window.addEventListener('task-created', refreshTasks)
    return () => window.removeEventListener('task-created', refreshTasks)
  }, [refreshTasks])

  const filteredTasks = useMemo(() => {
    const q = search.toLowerCase()
    return tasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
      if (q && !task.title.toLowerCase().includes(q)) return false
      return true
    })
  }, [tasks, statusFilter, priorityFilter, search])

  // ⚡ Bolt Optimization: Memoize handlers passed to React.memo(TaskRow)
  // Why: Inline functions break referential equality, causing all rows to re-render when TasksContent renders (e.g. on search).
  // Impact: Prevents O(N) child component re-renders per keystroke in search/filter.
  const handleToggleStatus = useCallback(async (task: TaskRowTask) => {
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
  }, [toast])

  const handleEdit = useCallback((task: TaskRowTask) => {
    setSelectedTask(task)
  }, [])

  const handleDelete = useCallback(async (task: TaskRowTask) => {
    setTasks((prev) => prev.filter((t) => t.id !== task.id))
    try {
      await fetch(`/api/tasks/${task.id}`, { method: 'DELETE' })
    } catch {
      refreshTasks()
    }
    toast('Task deleted', 'default')
  }, [refreshTasks, toast])

  const statusCounts = useMemo(() => {
    const counts = { todo: 0, in_progress: 0, done: 0, all: tasks.length }
    for (const t of tasks) {
      if (t.status in counts) counts[t.status as keyof typeof counts]++
    }
    return counts
  }, [tasks])

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-foreground">Tasks</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-muted-foreground">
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
              <SelectItem value="all">All ({statusCounts.all})</SelectItem>
              <SelectItem value="todo">To Do ({statusCounts.todo})</SelectItem>
              <SelectItem value="in_progress">In Progress ({statusCounts.in_progress})</SelectItem>
              <SelectItem value="done">Done ({statusCounts.done})</SelectItem>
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
        {filteredTasks.length === 0 ? (
          <EmptyState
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
