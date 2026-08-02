"use client"

import * as React from "react"
import Link from "next/link"
import {
  Plus,
  FolderKanban,
  MoreHorizontal,
  CheckCircle2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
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

export interface Project {
  id: string
  name: string
  description: string | null
  emoji: string | null
  color: string | null
  taskCount: number
  completedTasks: number
}

export function ProjectsContent({ initialProjects }: { initialProjects: Project[] }) {
  const [projects, setProjects] = React.useState<Project[]>(initialProjects)
  const [open, setOpen] = React.useState(false)
  const [newName, setNewName] = React.useState("")
  const [newDescription, setNewDescription] = React.useState("")
  const [newEmoji, setNewEmoji] = React.useState("📁")
  const [creating, setCreating] = React.useState(false)
  const { toast } = useToast()

  React.useEffect(() => {
    // Sync server-rendered initial data into locally-mutable list state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProjects(initialProjects)
  }, [initialProjects])

  const handleCreate = async () => {
    if (!newName.trim()) return
    setCreating(true)
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          description: newDescription.trim() || undefined,
          emoji: newEmoji,
        }),
      })
      if (!res.ok) throw new Error("Failed")
      const newProject = await res.json()
      setProjects((prev) => [
        {
          id: newProject.id,
          name: newProject.name,
          description: newProject.description ?? null,
          emoji: newProject.emoji ?? newEmoji,
          color: newProject.color ?? null,
          taskCount: 0,
          completedTasks: 0,
        },
        ...prev,
      ])
      setNewName("")
      setNewDescription("")
      setNewEmoji("📁")
      setOpen(false)
      toast("Project created successfully", "success")
    } catch {
      toast("Something went wrong", "error")
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage and track your team&apos;s projects</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
              <DialogDescription>
                Add a new project to organize your team&apos;s work.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3">
                <Select value={newEmoji} onValueChange={setNewEmoji}>
                  <SelectTrigger className="w-[70px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["📁", "🎨", "⚡", "📱", "✨", "🔧", "📊", "🚀", "💡", "🎯"].map((e) => (
                      <SelectItem key={e} value={e} className="text-lg">
                        {e}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Project name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <Textarea
                placeholder="Description (optional)"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={!newName.trim() || creating} loading={creating}>
                Create Project
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="No projects yet"
          description="Create your first project to start organizing work."
          action={{ label: "New Project", onClick: () => setOpen(true) }}
        />
      ) : (
        <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const progress =
              project.taskCount > 0
                ? Math.round((project.completedTasks / project.taskCount) * 100)
                : 0

            return (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <Card variant="hover" className="group cursor-pointer h-full">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl text-xl bg-accent">
                        {project.emoji || "📁"}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.preventDefault()
                        }}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-3">
                      <CardTitle className="text-base text-foreground">{project.name}</CardTitle>
                      <CardDescription className="mt-1 line-clamp-2">
                        {project.description || "No description"}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Progress value={progress} />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                          {project.completedTasks}/{project.taskCount} tasks
                        </div>
                        <span className="font-semibold">{progress}%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
