'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { X, Plus, Trash2, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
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
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function TaskDetailPanel({ task: initialTask, onClose }: TaskDetailPanelProps) {
  const [task, setTask] = useState(initialTask)
  const [newSubtask, setNewSubtask] = useState('')
  const [newComment, setNewComment] = useState('')
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleValue, setTitleValue] = useState(task.title)
  const [descValue, setDescValue] = useState(task.description)

  function handleSaveTitle() {
    setTask((prev) => ({ ...prev, title: titleValue }))
    setEditingTitle(false)
  }

  function handleSaveDescription() {
    setTask((prev) => ({ ...prev, description: descValue }))
  }

  function toggleSubtask(id: string) {
    setTask((prev) => ({
      ...prev,
      subtasks: prev.subtasks.map((st) =>
        st.id === id ? { ...st, completed: !st.completed } : st
      ),
    }))
  }

  function addSubtask() {
    if (!newSubtask.trim()) return
    setTask((prev) => ({
      ...prev,
      subtasks: [
        ...prev.subtasks,
        { id: `new-${Date.now()}`, title: newSubtask.trim(), completed: false },
      ],
    }))
    setNewSubtask('')
  }

  function removeSubtask(id: string) {
    setTask((prev) => ({
      ...prev,
      subtasks: prev.subtasks.filter((st) => st.id !== id),
    }))
  }

  function addComment() {
    if (!newComment.trim()) return
    setTask((prev) => ({
      ...prev,
      comments: [
        ...prev.comments,
        { id: `c-${Date.now()}`, author: 'You', content: newComment.trim(), time: 'Just now' },
      ],
    }))
    setNewComment('')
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
        className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-lg flex-col border-l border-gray-200 bg-white shadow-2xl"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <p className="text-xs text-gray-400">Task Details</p>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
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
                  className="cursor-pointer text-lg font-semibold text-gray-900 hover:text-gray-600"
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
                <label className="text-xs font-medium text-gray-500">Status</label>
                <Select
                  value={task.status}
                  onValueChange={(val) =>
                    setTask((prev) => ({ ...prev, status: val as TaskDetail['status'] }))
                  }
                >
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
                <Select
                  value={task.priority}
                  onValueChange={(val) =>
                    setTask((prev) => ({ ...prev, priority: val as TaskDetail['priority'] }))
                  }
                >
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
              <label className="text-xs font-medium text-gray-500">Due Date</label>
              <Input
                type="date"
                value={task.dueDate ? task.dueDate.split('T')[0] : ''}
                onChange={(e) =>
                  setTask((prev) => ({
                    ...prev,
                    dueDate: e.target.value ? new Date(e.target.value).toISOString() : null,
                  }))
                }
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-500">Description</label>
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
                <label className="text-xs font-medium text-gray-500">Labels</label>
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
                <label className="text-xs font-medium text-gray-500">
                  Subtasks
                  {totalSubtasks > 0 && (
                    <span className="ml-1.5 text-gray-400">
                      {completedSubtasks}/{totalSubtasks}
                    </span>
                  )}
                </label>
              </div>

              <div className="space-y-1.5">
                {task.subtasks.map((subtask) => (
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
              <label className="text-xs font-medium text-gray-500">
                Comments ({task.comments.length})
              </label>

              <div className="space-y-3">
                {task.comments.map((comment) => (
                  <div key={comment.id} className="rounded-lg bg-gray-50 p-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-900">{comment.author}</span>
                      <span className="text-xs text-gray-400">{comment.time}</span>
                    </div>
                    <p className="mt-1 text-sm text-gray-600">{comment.content}</p>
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

            <div className="space-y-1 text-xs text-gray-400">
              <p>Created: {formatDate(task.createdAt)}</p>
              <p>Updated: {formatDate(task.updatedAt)}</p>
            </div>
          </div>
        </ScrollArea>

        <div className="border-t border-gray-100 px-6 py-3">
          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            onClick={onClose}
          >
            Delete Task
          </Button>
        </div>
      </motion.div>
    </>
  )
}
