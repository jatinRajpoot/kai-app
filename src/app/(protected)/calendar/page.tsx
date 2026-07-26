"use client"

import * as React from "react"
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
import { Skeleton } from "@/components/ui/skeleton"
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

interface CalendarTask {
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
  urgent: { className: "bg-red-50 text-red-600 border-red-200", label: "Urgent" },
  high: { className: "bg-orange-50 text-orange-600 border-orange-200", label: "High" },
  medium: { className: "bg-yellow-50 text-yellow-600 border-yellow-200", label: "Medium" },
  low: { className: "bg-blue-50 text-blue-600 border-blue-200", label: "Low" },
  none: { className: "bg-gray-50 text-gray-600 border-gray-200", label: "None" },
}

const today = new Date()

function CalendarSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-36" />
        <div className="flex gap-1">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-8 w-8 rounded-md" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-6" />
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 35 }).map((_, i) => (
          <Skeleton key={i} className="h-[80px] rounded-lg" />
        ))}
      </div>
    </div>
  )
}

export default function CalendarPage() {
  const [tasks, setTasks] = React.useState<CalendarTask[]>([])
  const [loading, setLoading] = React.useState(true)
  const [currentMonth, setCurrentMonth] = React.useState(today)
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(today)
  const [direction, setDirection] = React.useState(0)

  React.useEffect(() => {
    fetch("/api/tasks")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setTasks(
            data
              .filter((t: Record<string, unknown>) => t.dueDate)
              .map((t: Record<string, unknown>) => ({
                id: t.id as string,
                title: t.title as string,
                date: new Date(t.dueDate as string).toISOString().split("T")[0],
                priority: t.priority as CalendarTask["priority"],
                projectName: (t.projectName as string | null) || null,
              }))
          )
        }
      })
      .catch(() => setTasks([]))
      .finally(() => setLoading(false))
  }, [])

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarStart = startOfWeek(monthStart)
  const calendarEnd = endOfWeek(monthEnd)

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd })

  const tasksForDate = (date: Date) =>
    tasks.filter((t) => {
      const taskDate = new Date(t.date)
      return isSameDay(taskDate, date)
    })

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
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Calendar</h1>
          <p className="mt-1 text-sm text-gray-500">Track your schedule and deadlines</p>
        </div>
        <Button size="sm" onClick={goToToday}>
          Today
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardContent className="p-6">
            {loading ? (
              <CalendarSkeleton />
            ) : (
              <>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-gray-900">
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
                    <div key={day} className="py-2 text-center text-xs font-medium text-gray-400">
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
                            isCurrentMonth ? "hover:bg-gray-50" : "opacity-30",
                            isSelected && "bg-gray-100 ring-1 ring-gray-200"
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-7 w-7 items-center justify-center rounded-full text-sm",
                              dayIsToday && !isSelected && "bg-black text-white font-semibold",
                              isSelected && "bg-gray-900 text-white font-semibold",
                              !dayIsToday && !isSelected && isCurrentMonth && "text-gray-900",
                              !isCurrentMonth && "text-gray-400"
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
                              <span className="text-[9px] text-gray-400">+{dayTasks.length - 3}</span>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </motion.div>
                </AnimatePresence>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-900">
                {selectedDate ? format(selectedDate, "EEEE, MMMM d") : "Select a day"}
              </h3>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <Separator className="mb-4" />

            <ScrollArea className="max-h-[400px]">
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-lg" />
                  ))}
                </div>
              ) : selectedTasks.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-400 mb-3">
                    <Clock className="h-5 w-5" />
                  </div>
                  <p className="text-sm text-gray-500">No tasks for this day</p>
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
                        className="rounded-lg border border-gray-100 p-3 hover:border-gray-200 transition-colors"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", priorityDot[task.priority])} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 leading-snug">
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
                                <span className="text-[11px] text-gray-400">{task.projectName}</span>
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
    </div>
  )
}
