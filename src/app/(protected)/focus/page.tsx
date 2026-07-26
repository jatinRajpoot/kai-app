"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Play, Pause, RotateCcw, Coffee, Zap, Timer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type SessionType = "focus" | "short_break" | "long_break"

const sessionConfig: Record<SessionType, { label: string; duration: number; color: string; icon: React.ReactNode }> = {
  focus: { label: "Focus", duration: 25 * 60, color: "text-foreground", icon: <Zap className="h-4 w-4" /> },
  short_break: { label: "Short Break", duration: 5 * 60, color: "text-green-500", icon: <Coffee className="h-4 w-4" /> },
  long_break: { label: "Long Break", duration: 15 * 60, color: "text-blue-500", icon: <Coffee className="h-4 w-4" /> },
}

const RADIUS = 120
const STROKE_WIDTH = 6
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function FocusPage() {
  const [sessionType, setSessionType] = React.useState<SessionType>("focus")
  const [timeLeft, setTimeLeft] = React.useState(sessionConfig.focus.duration)
  const [isRunning, setIsRunning] = React.useState(false)
  const [sessionsCompleted, setSessionsCompleted] = React.useState(3)
  const [totalFocusMinutes, setTotalFocusMinutes] = React.useState(75)

  const config = sessionConfig[sessionType]
  const progress = ((config.duration - timeLeft) / config.duration) * 100
  const strokeDashoffset = CIRCUMFERENCE - (progress / 100) * CIRCUMFERENCE

  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60

  React.useEffect(() => {
    if (!isRunning) return
    if (timeLeft <= 0) {
      setIsRunning(false)
      if (sessionType === "focus") {
        setSessionsCompleted((s) => s + 1)
        setTotalFocusMinutes((m) => m + 25)
      }
      return
    }
    const timer = setInterval(() => {
      setTimeLeft((t) => t - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [isRunning, timeLeft, sessionType])

  const handleStart = () => setIsRunning(true)
  const handlePause = () => setIsRunning(false)
  const handleReset = () => {
    setIsRunning(false)
    setTimeLeft(config.duration)
  }

  const switchSession = (type: SessionType) => {
    setIsRunning(false)
    setSessionType(type)
    setTimeLeft(sessionConfig[type].duration)
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 sm:px-6 py-6 sm:py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col items-center w-full max-w-xl"
      >
        {/* Session mode buttons */}
        <div className="mb-8 sm:mb-10 flex flex-wrap justify-center items-center gap-1.5 sm:gap-2 rounded-full bg-muted p-1.5">
          {(Object.entries(sessionConfig) as [SessionType, typeof config][]).map(([type, cfg]) => (
            <button
              key={type}
              onClick={() => switchSession(type)}
              className={cn(
                "flex items-center gap-2 rounded-full px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-semibold transition-all duration-150 cursor-pointer",
                sessionType === type
                  ? "bg-card text-foreground shadow-sm font-bold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {cfg.icon}
              {cfg.label}
            </button>
          ))}
        </div>

        {/* Circular SVG Timer */}
        <div className="relative flex items-center justify-center scale-90 sm:scale-100">
          <svg
            width="280"
            height="280"
            viewBox="0 0 280 280"
            className="-rotate-90"
          >
            <circle
              cx="140"
              cy="140"
              r={RADIUS}
              fill="none"
              stroke="var(--color-border)"
              strokeWidth={STROKE_WIDTH}
            />
            <motion.circle
              cx="140"
              cy="140"
              r={RADIUS}
              fill="none"
              stroke={sessionType === "focus" ? "var(--primary)" : sessionType === "short_break" ? "#22c55e" : "#3b82f6"}
              strokeWidth={STROKE_WIDTH}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              initial={{ strokeDashoffset: CIRCUMFERENCE }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${sessionType}-${isRunning}`}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="text-center"
              >
                <div className={cn("text-5xl sm:text-6xl font-light tracking-tighter tabular-nums text-foreground font-mono", config.color)}>
                  {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
                </div>
                <p className="mt-2 text-xs sm:text-sm font-semibold text-muted-foreground">{config.label}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Action Controls */}
        <div className="mt-8 sm:mt-12 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="icon"
            className="h-12 w-12 rounded-full"
            onClick={handleReset}
            title="Reset timer"
          >
            <RotateCcw className="h-5 w-5" />
          </Button>

          <Button
            size="lg"
            className={cn(
              "h-14 w-14 rounded-full p-0 flex items-center justify-center shadow-lg",
              isRunning ? "bg-muted text-foreground hover:bg-accent" : "bg-primary text-primary-foreground"
            )}
            onClick={isRunning ? handlePause : handleStart}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={isRunning ? "pause" : "play"}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                {isRunning ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-0.5" />}
              </motion.div>
            </AnimatePresence>
          </Button>
        </div>

        {/* Stats */}
        <div className="mt-12 sm:mt-16 grid grid-cols-2 gap-6 sm:gap-12 w-full">
          <motion.div
            className="text-center p-4 rounded-2xl border border-border/60 bg-card/60"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-foreground">
                <Timer className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">{sessionsCompleted}</p>
            <p className="mt-0.5 text-xs text-muted-foreground font-medium">Sessions today</p>
          </motion.div>

          <motion.div
            className="text-center p-4 rounded-2xl border border-border/60 bg-card/60"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-foreground">
                <Zap className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">{totalFocusMinutes}</p>
            <p className="mt-0.5 text-xs text-muted-foreground font-medium">Focus minutes</p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}
