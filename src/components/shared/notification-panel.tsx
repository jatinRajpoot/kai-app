"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Bell, CheckCheck, MessageSquare, Calendar, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

interface Notification {
  id: string
  title: string
  description: string
  time: string
  read: boolean
  type: "task" | "comment" | "calendar" | "system"
}

const typeIcons: Record<Notification["type"], React.ReactNode> = {
  task: <AlertCircle className="h-4 w-4 text-orange-500" />,
  comment: <MessageSquare className="h-4 w-4 text-blue-500" />,
  calendar: <Calendar className="h-4 w-4 text-purple-500" />,
  system: <Bell className="h-4 w-4 text-muted-foreground" />,
}

interface TaskLike {
  id: string
  title: string
  status: string
  dueDate: string | null
}

function isOverdue(dateStr: string): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const now = new Date()
    const todayKey = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-")
    return dateStr < todayKey
  }
  return new Date(dateStr) < new Date(new Date().toDateString())
}

function isToday(dateStr: string): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const now = new Date()
    const todayKey = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-")
    return dateStr === todayKey
  }
  return new Date(dateStr).toDateString() === new Date().toDateString()
}

interface NotificationPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NotificationPanel({ open, onOpenChange }: NotificationPanelProps) {
  const [notifications, setNotifications] = React.useState<Notification[]>([])
  const [loaded, setLoaded] = React.useState(false)

  // Build a real notification list from the user's tasks: overdue + due today.
  // This keeps the panel genuinely useful without a separate notification
  // service (the notifications table is unused by the UI).
  React.useEffect(() => {
    if (!open || loaded) return
    let cancelled = false
    fetch("/api/tasks")
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return
        const tasks = Array.isArray(data?.tasks) ? (data.tasks as TaskLike[]) : []
        const list: Notification[] = []

        for (const t of tasks) {
          if (t.status === "cancelled" || t.status === "done") continue
          if (!t.dueDate) continue
          if (isOverdue(t.dueDate)) {
            list.push({
              id: `overdue-${t.id}`,
              title: "Overdue task",
              description: t.title,
              time: "Overdue",
              read: false,
              type: "task",
            })
          } else if (isToday(t.dueDate)) {
            list.push({
              id: `due-${t.id}`,
              title: "Due today",
              description: t.title,
              time: "Today",
              read: false,
              type: "calendar",
            })
          }
        }

        if (!cancelled) {
          setNotifications(list)
          setLoaded(true)
        }
      })
      .catch(() => {
        if (!cancelled) setLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [open, loaded])

  const unreadCount = notifications.filter((n) => !n.read).length

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
  }

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => onOpenChange(false)}
          />
          <motion.div
            className="fixed right-4 top-16 z-50 w-[380px] rounded-xl border border-border bg-popover shadow-2xl"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-medium text-primary-foreground">
                    {unreadCount}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" onClick={markAllRead} className="h-7 text-xs text-muted-foreground">
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </Button>
              )}
            </div>
            <ScrollArea className="h-[400px]">
              <div className="p-1">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center py-16 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground mb-3">
                      <Bell className="h-5 w-5" />
                    </div>
                    <p className="text-sm text-muted-foreground">You&apos;re all caught up!</p>
                    <p className="mt-1 text-xs text-muted-foreground/70">
                      {loaded ? "No overdue or due-today tasks." : "Loading..."}
                    </p>
                  </div>
                ) : (
                  notifications.map((notification, index) => (
                    <React.Fragment key={notification.id}>
                      <motion.button
                        className={cn(
                          "flex w-full gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-accent",
                          !notification.read && "bg-accent/50"
                        )}
                        onClick={() => markAsRead(notification.id)}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                          {typeIcons[notification.type]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={cn("text-sm leading-snug", !notification.read ? "font-medium text-foreground" : "text-foreground/80")}>
                              {notification.title}
                            </p>
                            {!notification.read && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{notification.description}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">{notification.time}</p>
                        </div>
                      </motion.button>
                      {index < notifications.length - 1 && <Separator className="mx-3" />}
                    </React.Fragment>
                  ))
                )}
              </div>
            </ScrollArea>
            <div className="border-t border-border px-4 py-2.5">
              <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground" disabled>
                View all notifications
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
