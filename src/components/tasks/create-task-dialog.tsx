'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createTaskSchema, type CreateTaskInput } from '@/lib/validations/task'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/toast'

interface CreateTaskDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultDueDate?: string | null
}

interface ProjectOption {
  id: string
  name: string
}

export function CreateTaskDialog({ open, onOpenChange, defaultDueDate }: CreateTaskDialogProps) {
  const [loading, setLoading] = useState(false)
  const [projects, setProjects] = useState<ProjectOption[]>([])
  const [projectsLoading, setProjectsLoading] = useState(false)
  const { toast } = useToast()

  const form = useForm<CreateTaskInput>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium',
      status: 'todo',
      dueDate: defaultDueDate || undefined,
      projectId: undefined,
    },
  })

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = form

  const selectedPriority = watch('priority')
  const selectedProjectId = watch('projectId')

  useEffect(() => {
    if (open) {
      reset({
        title: '',
        description: '',
        priority: 'medium',
        status: 'todo',
        dueDate: defaultDueDate || undefined,
        projectId: undefined,
      })
      setProjectsLoading(true)
      fetch('/api/projects')
        .then((r) => r.json())
        .then((data) => {
          setProjects(Array.isArray(data) ? data : [])
        })
        .catch(() => setProjects([]))
        .finally(() => setProjectsLoading(false))
    }
  }, [open, defaultDueDate, reset])

  async function onSubmit(data: CreateTaskInput) {
    setLoading(true)
    try {
      const payload: Record<string, unknown> = {
        title: data.title,
        description: data.description || undefined,
        priority: data.priority,
        status: data.status,
      }
      if (data.dueDate) payload.dueDate = data.dueDate
      if (data.projectId) payload.projectId = data.projectId

      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        throw new Error('Failed to create task')
      }

      toast('Task created successfully', 'success')
      reset()
      onOpenChange(false)
      window.dispatchEvent(new CustomEvent('task-created'))
    } catch {
      toast('Something went wrong', 'error')
    } finally {
      setLoading(false)
    }
  }

  function handleOpenChange(open: boolean) {
    if (!open) {
      reset()
    }
    onOpenChange(open)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Create Task</DialogTitle>
          <DialogDescription>
            Add a new task to your workflow. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Title <span className="text-destructive">*</span>
            </label>
            <Input
              placeholder="What needs to be done?"
              {...register('title')}
              error={!!errors.title}
              helperText={errors.title?.message}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Description</label>
            <Textarea
              placeholder="Add more details..."
              rows={3}
              {...register('description')}
              className="resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Priority</label>
              <Select
                value={selectedPriority}
                onValueChange={(val) =>
                  setValue('priority', val as CreateTaskInput['priority'], {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select priority" />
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
              <label className="text-sm font-medium text-foreground">Due Date</label>
              <Input
                type="date"
                {...register('dueDate')}
                className="h-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Project</label>
            <Select
              value={selectedProjectId || '__none__'}
              onValueChange={(val) =>
                setValue(
                  'projectId',
                  val === '__none__' ? undefined : val,
                  { shouldValidate: true }
                )
              }
            >
              <SelectTrigger>
                <SelectValue placeholder={projectsLoading ? 'Loading projects...' : 'Assign to project'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">No project</SelectItem>
                {projects.map((proj) => (
                  <SelectItem key={proj.id} value={proj.id}>
                    {proj.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Create Task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
