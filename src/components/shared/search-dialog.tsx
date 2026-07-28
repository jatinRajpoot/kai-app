"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  Search,
  FileText,
  Folder,
  Calendar,
  Settings,
  BarChart3,
  Timer,
  ArrowRight,
} from "lucide-react"
import { Command as CommandPrimitive } from "cmdk"
import { Skeleton } from "@/components/ui/skeleton"
import { useNavigationStatus } from "@/components/shared/navigation-status"

interface SearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface SearchTask {
  id: string
  title: string
  projectName: string | null
  status: string
}

interface SearchProject {
  id: string
  name: string
  emoji: string | null
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  return (
    <AnimatePresence>
      {open && <SearchDialogContent onOpenChange={onOpenChange} />}
    </AnimatePresence>
  )
}

function SearchDialogContent({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const [tasks, setTasks] = React.useState<SearchTask[]>([])
  const [projects, setProjects] = React.useState<SearchProject[]>([])
  const [fetched, setFetched] = React.useState(false)
  const loading = !fetched

  React.useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    Promise.all([
      fetch("/api/tasks", { signal: controller.signal }).then((r) => r.json()),
      fetch("/api/projects", { signal: controller.signal }).then((r) => r.json()),
    ])
      .then(([tasksData, projectsData]) => {
        if (!cancelled) {
          setTasks(Array.isArray(tasksData) ? tasksData : [])
          setProjects(Array.isArray(projectsData) ? projectsData : [])
          setFetched(true)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTasks([])
          setProjects([])
          setFetched(true)
        }
      })
    return () => { cancelled = true; controller.abort() }
  }, [])

  const filteredTasks = tasks.filter(
    (t) =>
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      (t.projectName && t.projectName.toLowerCase().includes(query.toLowerCase()))
  )

  const filteredProjects = projects.filter(
    (p) => p.name.toLowerCase().includes(query.toLowerCase())
  )

  const { startNavigation } = useNavigationStatus()

  const handleSelect = (value: string) => {
    onOpenChange(false)
    let target = ""
    if (value.startsWith("project-")) {
      target = `/projects/${value.replace("project-", "")}`
    } else if (value.startsWith("task-")) {
      target = `/tasks/${value.replace("task-", "")}`
    } else if (value.startsWith("nav-")) {
      target = `/${value.replace("nav-", "")}`
    }
    if (target) {
      startNavigation(target)
      router.push(target)
    }
  }

  return (
    <div className="fixed inset-0 z-[9998]">
      <motion.div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.12 }}
        onClick={() => onOpenChange(false)}
      />
      <div className="fixed inset-0 flex items-start justify-center pt-[20vh]">
        <motion.div
          className="w-full max-w-lg overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl"
          initial={{ opacity: 0, scale: 0.96, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -10 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        >
          <CommandPrimitive shouldFilter={false} className="w-full">
            <div className="flex items-center border-b border-gray-200 px-3">
              <Search className="mr-2 h-4 w-4 shrink-0 text-gray-400" />
              <CommandPrimitive.Input
                value={query}
                onValueChange={setQuery}
                placeholder="Search tasks, projects, or actions..."
                className="flex h-12 w-full rounded-md bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
                autoFocus
              />
              <kbd className="pointer-events-none ml-2 hidden h-5 select-none items-center gap-1 rounded border border-gray-200 bg-gray-100 px-1.5 font-mono text-[10px] font-medium text-gray-500 sm:flex">
                ESC
              </kbd>
            </div>
            <CommandPrimitive.List className="max-h-[350px] overflow-y-auto p-1.5">
              <CommandPrimitive.Empty className="py-6 text-center text-sm text-gray-500">
                {loading ? (
                  <div className="space-y-2 px-3">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-3/4" />
                  </div>
                ) : (
                  `No results found for "${query}"`
                )}
              </CommandPrimitive.Empty>

              {filteredTasks.length > 0 && (
                <CommandPrimitive.Group heading="Tasks" className="px-1.5 py-2 text-xs font-medium text-gray-400">
                  {filteredTasks.slice(0, 8).map((task) => (
                    <CommandPrimitive.Item
                      key={`task-${task.id}`}
                      value={`task-${task.id}`}
                      onSelect={handleSelect}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-[selected=true]:bg-gray-100"
                    >
                      <FileText className="h-4 w-4 text-gray-400" />
                      <div className="flex-1">
                        <span className="text-gray-900">{task.title}</span>
                        {task.projectName && (
                          <span className="ml-2 text-xs text-gray-400">{task.projectName}</span>
                        )}
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-gray-300" />
                    </CommandPrimitive.Item>
                  ))}
                </CommandPrimitive.Group>
              )}

              {filteredProjects.length > 0 && (
                <CommandPrimitive.Group heading="Projects" className="px-1.5 py-2 text-xs font-medium text-gray-400">
                  {filteredProjects.map((project) => (
                    <CommandPrimitive.Item
                      key={`project-${project.id}`}
                      value={`project-${project.id}`}
                      onSelect={handleSelect}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-[selected=true]:bg-gray-100"
                    >
                      <Folder className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-900">{project.emoji || "📁"} {project.name}</span>
                      <ArrowRight className="ml-auto h-3.5 w-3.5 text-gray-300" />
                    </CommandPrimitive.Item>
                  ))}
                </CommandPrimitive.Group>
              )}

              {!query && (
                <CommandPrimitive.Group heading="Quick Actions" className="px-1.5 py-2 text-xs font-medium text-gray-400">
                  <CommandPrimitive.Item
                    value="nav-calendar"
                    onSelect={handleSelect}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-[selected=true]:bg-gray-100"
                  >
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-900">Open Calendar</span>
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-gray-300" />
                  </CommandPrimitive.Item>
                  <CommandPrimitive.Item
                    value="nav-focus"
                    onSelect={handleSelect}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-[selected=true]:bg-gray-100"
                  >
                    <Timer className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-900">Start Focus Session</span>
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-gray-300" />
                  </CommandPrimitive.Item>
                  <CommandPrimitive.Item
                    value="nav-analytics"
                    onSelect={handleSelect}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-[selected=true]:bg-gray-100"
                  >
                    <BarChart3 className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-900">View Analytics</span>
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-gray-300" />
                  </CommandPrimitive.Item>
                  <CommandPrimitive.Item
                    value="nav-settings"
                    onSelect={handleSelect}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-[selected=true]:bg-gray-100"
                  >
                    <Settings className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-900">Settings</span>
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-gray-300" />
                  </CommandPrimitive.Item>
                </CommandPrimitive.Group>
              )}
            </CommandPrimitive.List>
          </CommandPrimitive>
        </motion.div>
      </div>
    </div>
  )
}
