"use client"

import * as React from "react"
import { motion } from "framer-motion"
import {
  CheckCircle2,
  Clock,
  Target,
  Flame,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { cn } from "@/lib/utils"

interface TaskData {
  id: string
  title: string
  status: string
  priority: string
  completedAt: string | null
  dueDate: string | null
  createdAt: string
}

function CountUp({ target, duration = 1.5 }: { target: number; duration?: number }) {
  const [count, setCount] = React.useState(0)

  React.useEffect(() => {
    let startTime: number | null = null
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1)
      setCount(Math.floor(progress * target))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration])

  return <>{count}</>
}

export default function AnalyticsPage() {
  const [tasks, setTasks] = React.useState<TaskData[]>([])
  const [heatmapData, setHeatmapData] = React.useState<number[][]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    Promise.all([
      fetch("/api/tasks").then((r) => r.json()),
      fetch("/api/analytics/heatmap").then((r) => r.json()),
    ])
      .then(([tasksData, heatmap]) => {
        setTasks(Array.isArray(tasksData) ? tasksData : [])
        setHeatmapData(heatmap.weeks || [])
      })
      .catch(() => {
        setTasks([])
        setHeatmapData([])
      })
      .finally(() => setLoading(false))
  }, [])

  const totalTasks = tasks.length
  const completedTasks = tasks.filter((t) => t.status === "done").length
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  const priorityCounts = React.useMemo(() => {
    const counts: Record<string, number> = { urgent: 0, high: 0, medium: 0, low: 0, none: 0 }
    tasks.forEach((t) => {
      if (t.priority in counts) counts[t.priority]++
    })
    return counts
  }, [tasks])

  const nonNoneTasks = totalTasks - priorityCounts.none
  const priorityData = [
    { label: "Urgent", count: priorityCounts.urgent, percentage: nonNoneTasks > 0 ? Math.round((priorityCounts.urgent / nonNoneTasks) * 100) : 0, color: "bg-red-500" },
    { label: "High", count: priorityCounts.high, percentage: nonNoneTasks > 0 ? Math.round((priorityCounts.high / nonNoneTasks) * 100) : 0, color: "bg-orange-400" },
    { label: "Medium", count: priorityCounts.medium, percentage: nonNoneTasks > 0 ? Math.round((priorityCounts.medium / nonNoneTasks) * 100) : 0, color: "bg-amber-400" },
    { label: "Low", count: priorityCounts.low, percentage: nonNoneTasks > 0 ? Math.round((priorityCounts.low / nonNoneTasks) * 100) : 0, color: "bg-blue-400" },
  ]

  const weeklyData = React.useMemo(() => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    const now = new Date()
    const dayOfWeek = now.getDay()

    return days.map((day, i) => {
      const completedOnDay = tasks.filter((t) => {
        if (!t.completedAt) return false
        const d = new Date(t.completedAt)
        return d.getDay() === i
      }).length

      const totalOnDay = tasks.filter((t) => {
        const created = new Date(t.createdAt)
        const due = t.dueDate ? new Date(t.dueDate) : null
        const ref = now
        const dayStart = new Date(ref)
        dayStart.setDate(ref.getDate() - dayOfWeek + i)
        dayStart.setHours(0, 0, 0, 0)
        const dayEnd = new Date(dayStart)
        dayEnd.setHours(23, 59, 59, 999)

        return (created <= dayEnd) || (due && due >= dayStart)
      }).length

      return {
        day,
        completed: completedOnDay,
        total: Math.max(completedOnDay, totalOnDay, 1),
      }
    })
  }, [tasks])

  const recentActivity = React.useMemo(() => {
    const completed = tasks
      .filter((t) => t.status === "done" && t.completedAt)
      .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime())
      .slice(0, 6)

    return completed.map((t, i) => ({
      id: t.id,
      action: "Completed task",
      detail: t.title,
      time: formatTimeAgo(t.completedAt!),
      icon: <CheckCircle2 className="h-4 w-4 text-green-500" />,
      delay: i,
    }))
  }, [tasks])

  const heatmapColors = [
    "bg-muted",
    "bg-emerald-500/20",
    "bg-emerald-500/40",
    "bg-emerald-500/70",
    "bg-emerald-500",
  ]

  const heatmapMonths = React.useMemo(() => {
    if (heatmapData.length === 0) return []
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const today = new Date()
    const dayOfWeek = today.getDay()
    const weeksCount = heatmapData.length
    const cellSize = 13
    const gap = 3
    const cellTotal = cellSize + gap
    const months: { label: string; width: number }[] = []

    let lastMonth = -1
    for (let w = weeksCount - 1; w >= 0; w--) {
      const cellDate = new Date(today)
      cellDate.setDate(today.getDate() - (w * 7 + (dayOfWeek - 6)))
      const month = cellDate.getMonth()
      if (month !== lastMonth) {
        const sundayDate = new Date(today)
        sundayDate.setDate(today.getDate() - (w * 7 + dayOfWeek))
        const nextMonthStart = new Date(sundayDate.getFullYear(), sundayDate.getMonth() + 1, 1)
        const daysInThisMonthAtWeek = Math.min(7, Math.round((nextMonthStart.getTime() - sundayDate.getTime()) / 86400000))
        const width = daysInThisMonthAtWeek * cellTotal - gap
        months.unshift({ label: monthNames[month], width })
        lastMonth = month
      }
    }
    return months
  }, [heatmapData])

  const summaryStats = [
    { label: "Total Tasks", value: totalTasks, change: `${completedTasks} completed`, trend: "up" as const, icon: <CheckCircle2 className="h-5 w-5" /> },
    { label: "Completion Rate", value: completionRate, suffix: "%", change: completionRate > 50 ? "On track" : "Needs work", trend: completionRate > 50 ? "up" as const : "down" as const, icon: <Target className="h-5 w-5" /> },
    { label: "Focus Sessions", value: 0, change: "None yet", trend: "up" as const, icon: <Clock className="h-5 w-5" /> },
    { label: "Active Tasks", value: totalTasks - completedTasks, change: `${completedTasks} done`, trend: "up" as const, icon: <Flame className="h-5 w-5" /> },
  ]

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
        <Skeleton className="h-7 w-32 mb-2" />
        <Skeleton className="h-4 w-48 mb-8" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <Skeleton className="h-4 w-12" />
                </div>
                <div className="mt-4">
                  <Skeleton className="h-7 w-16" />
                  <Skeleton className="h-3 w-20 mt-1" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (totalTasks === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Analytics</h1>
          <p className="mt-1 text-sm text-muted-foreground">Track your productivity and progress</p>
        </div>
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="No analytics yet"
          description="Complete some tasks to see your analytics data."
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">Track your productivity and progress</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {summaryStats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08, type: "spring", stiffness: 300, damping: 24 }}
          >
            <Card variant="hover">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-foreground">
                    {stat.icon}
                  </div>
                  <span className={cn(
                    "flex items-center gap-0.5 text-xs font-semibold",
                    stat.trend === "up" ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
                  )}>
                    {stat.trend === "up" ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {stat.change}
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-2xl font-bold tracking-tight text-foreground">
                    {stat.suffix ? (
                      <><CountUp target={stat.value} />{stat.suffix}</>
                    ) : (
                      <CountUp target={stat.value} />
                    )}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-5 sm:p-6">
            <h3 className="text-sm font-bold text-foreground mb-6">Weekly Completion</h3>
            <div className="flex items-end gap-2 sm:gap-3 h-48">
              {weeklyData.map((day, index) => {
                const maxVal = Math.max(...weeklyData.map((d) => d.total))
                const completedHeight = (day.completed / maxVal) * 100
                const totalHeight = (day.total / maxVal) * 100

                return (
                  <div key={day.day} className="flex flex-1 flex-col items-center gap-2">
                    <div className="relative w-full flex flex-col items-center" style={{ height: "120px" }}>
                      <motion.div
                        className="absolute bottom-0 w-full max-w-[32px] rounded-t-md bg-muted"
                        initial={{ height: 0 }}
                        animate={{ height: `${totalHeight}%` }}
                        transition={{ delay: index * 0.06, duration: 0.5, ease: "easeOut" }}
                      />
                      <motion.div
                        className="absolute bottom-0 w-full max-w-[32px] rounded-t-md bg-primary"
                        initial={{ height: 0 }}
                        animate={{ height: `${completedHeight}%` }}
                        transition={{ delay: index * 0.06 + 0.2, duration: 0.5, ease: "easeOut" }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-muted-foreground">{day.day}</span>
                  </div>
                )
              })}
            </div>
            <div className="mt-4 flex items-center gap-4 text-xs font-medium text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-sm bg-primary" />
                Completed
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-sm bg-muted" />
                Total
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <h3 className="text-sm font-bold text-foreground mb-6">Task Distribution</h3>
            <div className="space-y-4">
              {priorityData.map((pItem, index) => (
                <div key={pItem.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-foreground">{pItem.label}</span>
                    <span className="text-xs text-muted-foreground">{pItem.count} tasks</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <motion.div
                      className={cn("h-full rounded-full", pItem.color)}
                      initial={{ width: 0 }}
                      animate={{ width: `${pItem.percentage}%` }}
                      transition={{ delay: index * 0.1 + 0.3, duration: 0.6, ease: "easeOut" }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-4 border-t border-border">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Total tasks</span>
                <span className="font-bold text-foreground">{totalTasks}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <Card>
          <CardContent className="p-5 sm:p-6">
            <h3 className="text-sm font-bold text-foreground mb-4">Productivity Heatmap</h3>
            <div className="overflow-x-auto pb-2">
              {heatmapData.length > 0 && (
                <div className="inline-flex gap-[3px] mb-1">
                  {heatmapMonths.map((month, i) => (
                    <span key={i} className="text-[10px] font-medium text-muted-foreground" style={{ width: month.width }}>
                      {month.label}
                    </span>
                  ))}
                </div>
              )}
              <div className="inline-flex gap-[3px]">
                {heatmapData.map((week, wi) => (
                  <div key={wi} className="flex flex-col gap-[3px]">
                    {week.map((level, di) => (
                      <motion.div
                        key={`${wi}-${di}`}
                        className={cn("h-[13px] w-[13px] rounded-[3px]", heatmapColors[level])}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: (wi * 7 + di) * 0.002, duration: 0.2 }}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 text-[10px] text-muted-foreground font-medium">
                <span>Less</span>
                {heatmapColors.map((color, i) => (
                  <div key={i} className={cn("h-[11px] w-[11px] rounded-[2px]", color)} />
                ))}
                <span>More</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 sm:p-6">
            <h3 className="text-sm font-bold text-foreground mb-4">Recent Activity</h3>
            {recentActivity.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-muted-foreground mb-3">
                  <Activity className="h-5 w-5" />
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground">No recent activity</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentActivity.map((actItem, index) => (
                  <motion.div
                    key={actItem.id}
                    className="flex items-start gap-3"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent">
                      {actItem.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm text-foreground">
                        <span className="font-semibold">{actItem.action}</span>{" "}
                        <span className="text-muted-foreground">{actItem.detail}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{actItem.time}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Just now"
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays === 1) return "Yesterday"
  return `${diffDays} days ago`
}
