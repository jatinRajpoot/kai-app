"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { motion, AnimatePresence } from "framer-motion"
import { X, CheckCircle2, AlertCircle, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

type ToastVariant = "default" | "success" | "error" | "warning"

interface Toast {
  id: string
  message: string
  variant: ToastVariant
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void
  dismiss: (id: string) => void
  toasts: Toast[]
}

const ToastContext = React.createContext<ToastContextValue | undefined>(undefined)

export function useToast() {
  const context = React.useContext(ToastContext)
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider")
  }
  return context
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([])
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = React.useCallback(
    (message: string, variant: ToastVariant = "default") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      setToasts((prev) => [...prev, { id, message, variant }])
      setTimeout(() => dismiss(id), 3000)
    },
    [dismiss]
  )

  return (
    <ToastContext.Provider value={{ toast, dismiss, toasts }}>
      {children}
      {mounted &&
        createPortal(
          <div className="pointer-events-none fixed bottom-0 right-0 z-[9999] flex flex-col gap-2 p-6">
            <AnimatePresence>
              {toasts.map((t) => (
                <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
              ))}
            </AnimatePresence>
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  )
}

const variantConfig: Record<
  ToastVariant,
  {
    icon: React.ReactNode
    className: string
    borderClass: string
  }
> = {
  default: {
    icon: null,
    className: "bg-foreground text-background font-medium shadow-xl",
    borderClass: "",
  },
  success: {
    icon: <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />,
    className: "bg-card text-card-foreground font-medium shadow-xl",
    borderClass: "border border-green-500/30",
  },
  error: {
    icon: <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />,
    className: "bg-card text-card-foreground font-medium shadow-xl",
    borderClass: "border border-red-500/30",
  },
  warning: {
    icon: <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />,
    className: "bg-card text-card-foreground font-medium shadow-xl",
    borderClass: "border border-amber-500/30",
  },
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: Toast
  onDismiss: (id: string) => void
}) {
  const config = variantConfig[toast.variant]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className={cn(
        "pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl px-4 py-3 shadow-lg backdrop-blur-sm",
        config.className,
        config.borderClass
      )}
    >
      {config.icon}
      <p className="flex-1 text-sm font-medium">{toast.message}</p>
      <button
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 rounded-md p-1 opacity-70 transition-opacity hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  )
}
