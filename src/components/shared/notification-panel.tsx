"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Bell, CheckCheck, MessageSquare, Calendar, Target, AlertCircle } from "lucide-react"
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
  type: "task" | "comment" | "calendar" | "focus" | "system"
}

const typeIcons: Record<Notification["type"], React.ReactNode> = {
  task: <AlertCircle className="h-4 w-4 text-orange-500" />,
  comment: <MessageSquare className="h-4 w-4 text-blue-500" />,
  calendar: <Calendar className="h-4 w-4 text-purple-500" />,
  focus: <Target className="h-4 w-4 text-green-500" />,
  system: <Bell className="h-4 w-4 text-gray-500" />,
}

interface NotificationPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NotificationPanel({ open, onOpenChange }: NotificationPanelProps) {
  const [notifications, setNotifications] = React.useState<Notification[]>([])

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
            className="fixed right-4 top-16 z-50 w-[380px] rounded-xl border border-gray-200 bg-white shadow-2xl"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1.5 text-[10px] font-medium text-white">
                    {unreadCount}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" onClick={markAllRead} className="h-7 text-xs text-gray-500">
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </Button>
              )}
            </div>
            <ScrollArea className="h-[400px]">
              <div className="p-1">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center py-16 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-400 mb-3">
                      <Bell className="h-5 w-5" />
                    </div>
                    <p className="text-sm text-gray-500">No notifications</p>
                  </div>
                ) : (
                  notifications.map((notification, index) => (
                    <React.Fragment key={notification.id}>
                      <motion.button
                        className={cn(
                          "flex w-full gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-gray-50",
                          !notification.read && "bg-gray-50/50"
                        )}
                        onClick={() => markAsRead(notification.id)}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                          {typeIcons[notification.type]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={cn("text-sm leading-snug", !notification.read ? "font-medium text-gray-900" : "text-gray-700")}>
                              {notification.title}
                            </p>
                            {!notification.read && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-black" />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-gray-500 line-clamp-1">{notification.description}</p>
                          <p className="mt-1 text-[11px] text-gray-400">{notification.time}</p>
                        </div>
                      </motion.button>
                      {index < notifications.length - 1 && <Separator className="mx-3" />}
                    </React.Fragment>
                  ))
                )}
              </div>
            </ScrollArea>
            <div className="border-t border-gray-100 px-4 py-2.5">
              <Button variant="ghost" size="sm" className="w-full text-xs text-gray-500">
                View all notifications
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
