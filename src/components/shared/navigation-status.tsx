"use client"

import * as React from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { Loader2, CheckCircle2, Compass, Sparkles, Layers } from "lucide-react"
import { cn } from "@/lib/utils"

export type NavigationStage =
  | "idle"
  | "navigating"
  | "skeleton"
  | "rendering"
  | "completed"

interface NavigationStatusContextType {
  stage: NavigationStage
  progress: number
  targetPath: string | null
  targetLabel: string | null
  startNavigation: (targetHref: string) => void
  markSkeletonMounted: () => void
  markSkeletonUnmounted: () => void
  markPageLoaded: () => void
}

const NavigationStatusContext = React.createContext<
  NavigationStatusContextType | undefined
>(undefined)

const ROUTE_LABELS: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/projects": "Projects",
  "/tasks": "Tasks",
  "/calendar": "Calendar",
  "/analytics": "Analytics",
  "/settings": "Settings",
}

function getRouteLabel(pathname: string): string {
  for (const [path, label] of Object.entries(ROUTE_LABELS)) {
    if (pathname === path || pathname.startsWith(path + "/")) {
      return label
    }
  }
  const parts = pathname.split("/").filter(Boolean)
  if (parts.length > 0) {
    const last = parts[parts.length - 1]
    return last.charAt(0).toUpperCase() + last.slice(1)
  }
  return "Page"
}

// Inner component wrapped in Suspense for useSearchParams() safety during SSG
function SearchParamsWatcher({
  onUrlChange,
}: {
  onUrlChange: (url: string) => void
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentUrl = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : "")

  React.useEffect(() => {
    onUrlChange(currentUrl)
  }, [currentUrl, onUrlChange])

  return null
}

export function NavigationStatusProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  const [stage, setStage] = React.useState<NavigationStage>("idle")
  const [progress, setProgress] = React.useState<number>(0)
  const [targetPath, setTargetPath] = React.useState<string | null>(null)
  const [targetLabel, setTargetLabel] = React.useState<string | null>(null)

  const isSkeletonActive = React.useRef(false)
  const progressTimerRef = React.useRef<NodeJS.Timeout | null>(null)
  const resetTimerRef = React.useRef<NodeJS.Timeout | null>(null)

  // Clear timers helper
  const clearTimers = React.useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current)
      progressTimerRef.current = null
    }
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
    }
  }, [])

  // Start Navigation manually or via link click
  const startNavigation = React.useCallback(
    (targetHref: string) => {
      try {
        const url = new URL(targetHref, window.location.origin)
        if (url.pathname === window.location.pathname && url.search === window.location.search) {
          return
        }

        clearTimers()
        const label = getRouteLabel(url.pathname)
        setTargetPath(url.pathname)
        setTargetLabel(label)
        setStage("navigating")
        setProgress(15)

        // Incrementally simulate initial progress towards 35%
        progressTimerRef.current = setInterval(() => {
          setProgress((prev) => {
            if (prev >= 35) {
              if (progressTimerRef.current) clearInterval(progressTimerRef.current)
              return 35
            }
            return prev + 5
          })
        }, 100)
      } catch {
        // Fallback for invalid URLs
      }
    },
    [clearTimers]
  )

  // Skeleton mounted hook
  const markSkeletonMounted = React.useCallback(() => {
    isSkeletonActive.current = true
    clearTimers()
    setStage("skeleton")
    setProgress((prev) => Math.max(prev, 40))

    // Increment progress during skeleton load towards 75%
    progressTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 75) {
          if (progressTimerRef.current) clearInterval(progressTimerRef.current)
          return 75
        }
        return prev + 3
      })
    }, 150)
  }, [clearTimers])

  // Complete navigation
  const markPageLoaded = React.useCallback(() => {
    clearTimers()
    setStage("completed")
    setProgress(100)

    resetTimerRef.current = setTimeout(() => {
      setStage("idle")
      setProgress(0)
      setTargetPath(null)
      setTargetLabel(null)
    }, 500)
  }, [clearTimers])

  // Skeleton unmounted hook
  const markSkeletonUnmounted = React.useCallback(() => {
    isSkeletonActive.current = false
    clearTimers()
    setStage("rendering")
    setProgress((prev) => Math.max(prev, 80))

    // Progress towards 95% while page mounts and settles
    progressTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) {
          if (progressTimerRef.current) clearInterval(progressTimerRef.current)
          return 95
        }
        return prev + 2
      })
    }, 100)

    // Schedule completion after page renders
    resetTimerRef.current = setTimeout(() => {
      markPageLoaded()
    }, 350)
  }, [clearTimers, markPageLoaded])

  // Handle URL change from SearchParamsWatcher
  const prevUrlRef = React.useRef(pathname)
  const handleUrlChange = React.useCallback(
    (newUrl: string) => {
      if (prevUrlRef.current !== newUrl) {
        prevUrlRef.current = newUrl

        if (stage !== "idle" && stage !== "completed") {
          if (!isSkeletonActive.current) {
            setStage("rendering")
            setProgress(90)
            resetTimerRef.current = setTimeout(() => {
              markPageLoaded()
            }, 300)
          }
        }
      }
    },
    [stage, markPageLoaded]
  )

  // Global link click listener to detect internal link clicks
  React.useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) {
        return
      }

      const target = e.target as HTMLElement | null
      const anchor = target?.closest("a") as HTMLAnchorElement | null

      if (!anchor || !anchor.href) return
      if (anchor.target && anchor.target !== "_self") return
      if (anchor.hasAttribute("download")) return

      const url = new URL(anchor.href, window.location.origin)
      if (url.origin !== window.location.origin) return

      const isSamePage = url.pathname === window.location.pathname && url.search === window.location.search
      if (isSamePage) return

      startNavigation(url.pathname + url.search)
    }

    const handlePopState = () => {
      startNavigation(window.location.pathname + window.location.search)
    }

    document.addEventListener("click", handleDocumentClick, true)
    window.addEventListener("popstate", handlePopState)

    return () => {
      document.removeEventListener("click", handleDocumentClick, true)
      window.removeEventListener("popstate", handlePopState)
    }
  }, [startNavigation])

  // Memoize so interval-driven progress ticks (setProgress every ~100ms) don't
  // re-render every consumer under this root-layout provider on each tick.
  const contextValue = React.useMemo(
    () => ({
      stage,
      progress,
      targetPath,
      targetLabel,
      startNavigation,
      markSkeletonMounted,
      markSkeletonUnmounted,
      markPageLoaded,
    }),
    [stage, progress, targetPath, targetLabel, startNavigation, markSkeletonMounted, markSkeletonUnmounted, markPageLoaded]
  )

  return (
    <NavigationStatusContext.Provider value={contextValue}>
      <React.Suspense fallback={null}>
        <SearchParamsWatcher onUrlChange={handleUrlChange} />
      </React.Suspense>
      {children}
    </NavigationStatusContext.Provider>
  )
}

export function useNavigationStatus() {
  const context = React.useContext(NavigationStatusContext)
  if (!context) {
    throw new Error("useNavigationStatus must be used within a NavigationStatusProvider")
  }
  return context
}

export function NavigationStatusBar() {
  const { stage, progress, targetLabel } = useNavigationStatus()

  if (stage === "idle") return null

  const isComplete = stage === "completed"

  let statusText = "Navigating..."
  let Icon = Compass

  if (stage === "navigating") {
    statusText = targetLabel ? `Navigating to ${targetLabel}...` : "Navigating..."
    Icon = Compass
  } else if (stage === "skeleton") {
    statusText = targetLabel ? `Loading ${targetLabel} layout...` : "Loading page skeleton..."
    Icon = Layers
  } else if (stage === "rendering") {
    statusText = targetLabel ? `Rendering ${targetLabel}...` : "Rendering page content..."
    Icon = Sparkles
  } else if (stage === "completed") {
    statusText = targetLabel ? `${targetLabel} ready!` : "Page ready!"
    Icon = CheckCircle2
  }

  return (
    <>
      {/* Top Fixed Gradient Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none h-1 bg-transparent">
        <div
          className={cn(
            "h-full bg-gradient-to-r from-primary via-indigo-500 to-emerald-400 shadow-[0_0_12px_rgba(59,130,246,0.7)] transition-all duration-300 ease-out",
            isComplete && "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.8)]"
          )}
          style={{
            width: `${progress}%`,
            opacity: 1,
          }}
        />
      </div>

      {/* Floating Status Pill Indicator */}
      <div
        className={cn(
          "fixed top-3 left-1/2 -translate-x-1/2 z-[9998] pointer-events-none flex items-center gap-2.5 rounded-full border border-border/80 bg-background/90 px-4 py-1.5 text-xs font-semibold text-foreground shadow-xl backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-top-2",
          isComplete
            ? "border-emerald-500/40 bg-emerald-950/20 text-emerald-600 dark:text-emerald-400"
            : "border-primary/30"
        )}
      >
        {isComplete ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 animate-in zoom-in" />
        ) : (
          <div className="relative flex items-center justify-center">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            <Icon className="h-2 w-2 absolute text-primary/70" />
          </div>
        )}
        <span className="tracking-tight">{statusText}</span>
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold leading-none",
            isComplete
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "bg-primary/10 text-primary"
          )}
        >
          {Math.round(progress)}%
        </span>
      </div>
    </>
  )
}
