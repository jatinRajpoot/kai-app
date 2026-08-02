"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import dynamic from "next/dynamic"
import { cn } from "@/lib/utils"
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  isToday,
  eachDayOfInterval,
} from "date-fns"

// Heavy form/validation (zod + react-hook-form) only loads when the dialog opens
const CreateTaskDialog = dynamic(
  () => import("@/components/tasks/create-task-dialog").then((m) => m.CreateTaskDialog),
  { ssr: false }
)

export interface CalendarTask {
  id: string
  title: string
  date: string
  priority: "urgent" | "high" | "medium" | "low" | "none"
  projectName: string | null
}

const priorityDot: Record<string, string> = {
  urgent: "bg-red-500",
  high: "bg-orange-400",
  medium: "bg-yellow-400",
  low: "bg-blue-400",
  none: "bg-gray-300",
}

const priorityBadge: Record<string, { className: string; label: string }> = {
  urgent: { className: "bg-red-500/10 text-red-600 border-red-500/30 dark:text-red-400", label: "Urgent" },
  high: { className: "bg-orange-500/10 text-orange-600 border-orange-500/30 dark:text-orange-400", label: "High" },
  medium: { className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30 dark:text-yellow-400", label: "Medium" },
  low: { className: "bg-blue-500/10 text-blue-600 border-blue-500/30 dark:text-blue-400", label: "Low" },
  none: { className: "bg-muted text-muted-foreground border-border", label: "None" },
}

const today = new Date()

export function CalendarContent({ initialTasks }: { initialTasks: CalendarTask[] }) {
  const router = useRouter()
  const [tasks] = React.useState<CalendarTask[]>(initialTasks)
  const [currentMonth, setCurrentMonth] = React.useState(today)
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(today)
  const [direction, setDirection] = React.useState(0)
  const [createOpen, setCreateOpen] = React.useState(false)

  // The calendar is server-rendered; a full router refresh re-fetches tasks so a
  // newly created task appears on the grid immediately.
  React.useEffect(() => {
    const handler = () => router.refresh()
    window.addEventListener("task-created", handler)
    return () => window.removeEventListener("task-created", handler)
  }, [router])

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarStart = startOfWeek(monthStart)
  const calendarEnd = endOfWeek(monthEnd)

  const days = React.useMemo(
    () => eachDayOfInterval({ start: calendarStart, end: calendarEnd }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- derived from currentMonth
    [currentMonth]
  )

  const tasksByDate = React.useMemo(() => {
    const map = new Map<string, CalendarTask[]>()
    for (const task of tasks) {
      const list = map.get(task.date)
      if (list) list.push(task)
      else map.set(task.date, [task])
    }
    return map
  }, [tasks])

  const tasksForDate = React.useCallback(
    (date: Date) => tasksByDate.get(format(date, "yyyy-MM-dd")) ?? [],
    [tasksByDate]
  )

  const selectedTasks = selectedDate ? tasksForDate(selectedDate) : []

  const goToPrev = () => {
    setDirection(-1)
    setCurrentMonth(subMonths(currentMonth, 1))
  }

  const goToNext = () => {
    setDirection(1)
    setCurrentMonth(addMonths(currentMonth, 1))
  }

  const goToToday = () => {
    setDirection(0)
    setCurrentMonth(today)
    setSelectedDate(today)
  }

  const monthVariants = {
    enter: (dir: number) => ({
      x: dir >= 0 ? 40 : -40,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir >= 0 ? -40 : 40,
      opacity: 0,
    }),
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Calendar</h1>
          <p className="mt-1 text-sm text-muted-foreground">Track your schedule and deadlines</p>
        </div>
        <Button size="sm" onClick={goToToday}>
          Today
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">
                {format(currentMonth, "MMMM yyyy")}
              </h2>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={goToPrev}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={goToNext}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-px">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className="py-2 text-center text-xs font-medium text-muted-foreground">
                  {day}
                </div>
              ))}
            </div>

            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={format(currentMonth, "yyyy-MM")}
                className="grid grid-cols-7 gap-px"
                variants={monthVariants}
                initial="enter"
                animate="center"
                exit="exit"
                custom={direction}
                transition={{ duration: 0.2, ease: "easeInOut" }}
              >
                {days.map((day) => {
                  const dayTasks = tasksForDate(day)
                  const isCurrentMonth = isSameMonth(day, currentMonth)
                  const isSelected = selectedDate && isSameDay(day, selectedDate)
                  const dayIsToday = isToday(day)

                  return (
                    <button
                      key={day.toISOString()}
                      onClick={() => setSelectedDate(day)}
                      className={cn(
                        "relative flex min-h-[80px] flex-col items-start p-2 text-left transition-colors rounded-lg",
                        isCurrentMonth ? "hover:bg-accent" : "opacity-30",
                        isSelected && "bg-accent ring-1 ring-border"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-full text-sm",
                          dayIsToday && !isSelected && "bg-foreground text-background font-semibold",
                          isSelected && "bg-foreground text-background font-semibold",
                          !dayIsToday && !isSelected && isCurrentMonth && "text-foreground",
                          !isCurrentMonth && "text-muted-foreground"
                        )}
                      >
                        {format(day, "d")}
                      </span>
                      <div className="mt-1 flex flex-wrap gap-0.5">
                        {dayTasks.slice(0, 3).map((task) => (
                          <div
                            key={task.id}
                            className={cn("h-1.5 w-1.5 rounded-full", priorityDot[task.priority])}
                          />
                        ))}
                        {dayTasks.length > 3 && (
                          <span className="text-[9px] text-muted-foreground">+{dayTasks.length - 3}</span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </motion.div>
            </AnimatePresence>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">
                {selectedDate ? format(selectedDate, "EEEE, MMMM d") : "Select a day"}
              </h3>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setCreateOpen(true)}
                aria-label="Add task for selected day"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <Separator className="mb-4" />

            <ScrollArea className="max-h-[400px]">
              {selectedTasks.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground mb-3">
                    <Clock className="h-5 w-5" />
                  </div>
                  <p className="text-sm text-muted-foreground">No tasks for this day</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <AnimatePresence>
                    {selectedTasks.map((task, index) => (
                      <motion.div
                        key={task.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ delay: index * 0.04 }}
                        className="rounded-lg border border-border p-3 hover:border-muted-foreground/40 transition-colors"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", priorityDot[task.priority])} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground leading-snug">
                              {task.title}
                            </p>
                            <div className="mt-1.5 flex items-center gap-2">
                              <Badge
                                variant="outline"
                                className={cn("text-[10px] border", priorityBadge[task.priority]?.className)}
                              >
                                {priorityBadge[task.priority]?.label || task.priority}
                              </Badge>
                              {task.projectName && (
                                <span className="text-[11px] text-muted-foreground">{task.projectName}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {createOpen && (
        <CreateTaskDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          defaultDueDate={selectedDate ? format(selectedDate, "yyyy-MM-dd") : null}
        />
      )}
    </div>
  )
}
