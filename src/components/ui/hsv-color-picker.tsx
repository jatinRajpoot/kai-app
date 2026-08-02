"use client"

// The color picker mirrors an external prop (color) into internal HSV state.
/* eslint-disable react-hooks/set-state-in-effect */

import * as React from "react"
import { Copy, Check, Sliders, Disc, LayoutGrid } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  hexToHsv,
  hsvToHex,
  hsvToRgb,
  HSV,
} from "@/lib/hsv-utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export interface HsvColorPickerProps {
  color: string // Hex code e.g. "#6366f1"
  onChange: (hex: string) => void
  className?: string
}

const PRESET_SWATCHES = [
  "#6366f1", // Indigo
  "#8b5cf6", // Violet
  "#ec4899", // Pink
  "#f43f5e", // Rose
  "#f59e0b", // Amber
  "#10b981", // Emerald
  "#06b6d4", // Cyan
  "#0284c7", // Ocean Blue
  "#3b82f6", // Blue
  "#84cc16", // Lime
  "#a855f7", // Purple
  "#18181b", // Dark Obsidian
]

export function HsvColorPicker({
  color,
  onChange,
  className,
}: HsvColorPickerProps) {
  // Mode: "wheel" (Color Wheel) or "box" (2D Sat/Val Box)
  const [pickerMode, setPickerMode] = React.useState<"wheel" | "box">("wheel")

  // Current HSV state
  const [hsv, setHsv] = React.useState<HSV>(() => hexToHsv(color))
  const [hexInput, setHexInput] = React.useState<string>(color)
  const [copied, setCopied] = React.useState(false)

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const isDraggingWheel = React.useRef(false)
  const isDraggingBox = React.useRef(false)
  const boxRef = React.useRef<HTMLDivElement | null>(null)

  // Sync internal state when color prop changes externally
  React.useEffect(() => {
    if (color && color.toLowerCase() !== hsvToHex(hsv).toLowerCase()) {
      const parsed = hexToHsv(color)
      setHsv(parsed)
      setHexInput(color)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color])

  // Update parent when HSV changes
  const updateHsv = React.useCallback(
    (newHsv: HSV) => {
      const clamped: HSV = {
        h: Math.round(((newHsv.h % 360) + 360) % 360),
        s: Math.round(Math.max(0, Math.min(100, newHsv.s))),
        v: Math.round(Math.max(0, Math.min(100, newHsv.v))),
      }
      setHsv(clamped)
      const newHex = hsvToHex(clamped)
      setHexInput(newHex)
      onChange(newHex)
    },
    [onChange]
  )

  // Draw Canvas Color Wheel
  React.useEffect(() => {
    if (pickerMode !== "wheel") return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const size = canvas.width
    const center = size / 2
    const radius = center - 4 // Leave padding for border ring

    const imgData = ctx.createImageData(size, size)
    const data = imgData.data

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - center
        const dy = y - center
        const distance = Math.sqrt(dx * dx + dy * dy)

        if (distance <= radius) {
          // Angle in degrees [0, 360)
          let angle = Math.atan2(dy, dx) * (180 / Math.PI)
          if (angle < 0) angle += 360

          const sat = (distance / radius) * 100
          // Draw wheel with maximum brightness (100) or current V for realistic rendering
          const rgb = hsvToRgb({ h: angle, s: sat, v: 100 })

          const idx = (y * size + x) * 4
          data[idx] = rgb.r
          data[idx + 1] = rgb.g
          data[idx + 2] = rgb.b
          data[idx + 3] = 255
        }
      }
    }

    ctx.putImageData(imgData, 0, 0)
  }, [pickerMode])

  // Handle Wheel Mouse / Touch Dragging
  const handleWheelPointer = React.useCallback(
    (e: React.PointerEvent<HTMLCanvasElement> | PointerEvent) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const radius = rect.width / 2 - 4

      const dx = e.clientX - centerX
      const dy = e.clientY - centerY
      const distance = Math.sqrt(dx * dx + dy * dy)

      let angle = Math.atan2(dy, dx) * (180 / Math.PI)
      if (angle < 0) angle += 360

      const newSat = Math.min(100, (distance / radius) * 100)
      // If current value is 0 (pitch black), boost to 100 so color selection is visible
      const newVal = hsv.v < 5 ? 100 : hsv.v

      updateHsv({
        h: Math.round(angle),
        s: Math.round(newSat),
        v: newVal,
      })
    },
    [hsv.v, updateHsv]
  )

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingWheel.current = true
    canvasRef.current?.setPointerCapture(e.pointerId)
    handleWheelPointer(e)
  }

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDraggingWheel.current) {
      handleWheelPointer(e)
    }
  }

  const handleWheelPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDraggingWheel.current) {
      isDraggingWheel.current = false
      try {
        canvasRef.current?.releasePointerCapture(e.pointerId)
      } catch {}
    }
  }

  // Handle 2D Box Mouse / Touch Dragging
  const handleBoxPointer = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement> | PointerEvent) => {
      const box = boxRef.current
      if (!box) return
      const rect = box.getBoundingClientRect()

      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
      const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top))

      const newS = Math.round((x / rect.width) * 100)
      const newV = Math.round((1 - y / rect.height) * 100)

      updateHsv({
        ...hsv,
        s: newS,
        v: newV,
      })
    },
    [hsv, updateHsv]
  )

  const handleBoxPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingBox.current = true
    boxRef.current?.setPointerCapture(e.pointerId)
    handleBoxPointer(e)
  }

  const handleBoxPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingBox.current) {
      handleBoxPointer(e)
    }
  }

  const handleBoxPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingBox.current) {
      isDraggingBox.current = false
      try {
        boxRef.current?.releasePointerCapture(e.pointerId)
      } catch {}
    }
  }

  // Calculate Wheel Handle Position
  const wheelHandleStyle = React.useMemo(() => {
    const radiusPercent = (hsv.s / 100) * 46 // % radius from center
    const angleRad = hsv.h * (Math.PI / 180)
    const x = 50 + radiusPercent * Math.cos(angleRad)
    const y = 50 + radiusPercent * Math.sin(angleRad)
    return {
      left: `${x}%`,
      top: `${y}%`,
    }
  }, [hsv.h, hsv.s])

  const copyHex = () => {
    navigator.clipboard.writeText(hexInput)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className={cn("p-4 rounded-2xl border border-border bg-card shadow-sm space-y-4 max-w-md", className)}>
      {/* Header & Mode Switcher */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-primary" />
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">HSV Color Wheel</span>
        </div>
        <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setPickerMode("wheel")}
            className={cn(
              "flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              pickerMode === "wheel"
                ? "bg-card text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Disc className="h-3.5 w-3.5" />
            Wheel
          </button>
          <button
            type="button"
            onClick={() => setPickerMode("box")}
            className={cn(
              "flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
              pickerMode === "box"
                ? "bg-card text-primary shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            2D Box
          </button>
        </div>
      </div>

      {/* Main Interactive Canvas Color Wheel OR 2D Sat/Val Box */}
      <div className="flex justify-center my-2">
        {pickerMode === "wheel" ? (
          <div className="relative w-52 h-52 sm:w-60 sm:h-60 select-none touch-none">
            <canvas
              ref={canvasRef}
              width={240}
              height={240}
              onPointerDown={handleWheelPointerDown}
              onPointerMove={handleWheelPointerMove}
              onPointerUp={handleWheelPointerUp}
              className="w-full h-full rounded-full cursor-crosshair shadow-md border-2 border-border"
            />
            {/* Color Wheel Indicator Handle */}
            <div
              className="absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white shadow-lg pointer-events-none transition-transform duration-75 ring-2 ring-black/30"
              style={{
                ...wheelHandleStyle,
                backgroundColor: hsvToHex(hsv),
              }}
            />
            {/* Center Color Swatch */}
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-white shadow-md flex items-center justify-center pointer-events-none"
              style={{ backgroundColor: hsvToHex(hsv) }}
            >
              <div className="w-3 h-3 rounded-full bg-white/40" />
            </div>
          </div>
        ) : (
          <div
            ref={boxRef}
            onPointerDown={handleBoxPointerDown}
            onPointerMove={handleBoxPointerMove}
            onPointerUp={handleBoxPointerUp}
            className="relative w-full h-44 rounded-xl cursor-crosshair overflow-hidden border border-border shadow-inner select-none touch-none"
            style={{
              backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
            }}
          >
            {/* Saturation gradient layer (white to transparent) */}
            <div
              className="absolute inset-0"
              style={{
                background: "linear-gradient(to right, #fff, transparent)",
              }}
            />
            {/* Value gradient layer (transparent to black) */}
            <div
              className="absolute inset-0"
              style={{
                background: "linear-gradient(to top, #000, transparent)",
              }}
            />
            {/* Box Indicator Handle */}
            <div
              className="absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white shadow-lg pointer-events-none transition-transform duration-75 ring-2 ring-black/30"
              style={{
                left: `${hsv.s}%`,
                top: `${100 - hsv.v}%`,
                backgroundColor: hsvToHex(hsv),
              }}
            />
          </div>
        )}
      </div>

      {/* Sliders Section */}
      <div className="space-y-3 pt-1">
        {/* Hue Slider (Always visible in Box mode, or fine-tune slider in Wheel mode) */}
        <div>
          <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1.5">
            <span>Hue Angle (H)</span>
            <span className="font-mono text-foreground">{hsv.h}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={360}
            value={hsv.h}
            onChange={(e) => updateHsv({ ...hsv, h: Number(e.target.value) })}
            className="w-full h-3 rounded-lg appearance-none cursor-pointer border border-border"
            style={{
              background:
                "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
            }}
          />
        </div>

        {/* Saturation Slider */}
        <div>
          <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1.5">
            <span>Saturation (S)</span>
            <span className="font-mono text-foreground">{hsv.s}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={hsv.s}
            onChange={(e) => updateHsv({ ...hsv, s: Number(e.target.value) })}
            className="w-full h-3 rounded-lg appearance-none cursor-pointer border border-border"
            style={{
              background: `linear-gradient(to right, ${hsvToHex({ h: hsv.h, s: 0, v: hsv.v })}, ${hsvToHex({ h: hsv.h, s: 100, v: hsv.v })})`,
            }}
          />
        </div>

        {/* Value / Brightness Slider */}
        <div>
          <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1.5">
            <span>Value / Brightness (V)</span>
            <span className="font-mono text-foreground">{hsv.v}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={hsv.v}
            onChange={(e) => updateHsv({ ...hsv, v: Number(e.target.value) })}
            className="w-full h-3 rounded-lg appearance-none cursor-pointer border border-border"
            style={{
              background: `linear-gradient(to right, #000000, ${hsvToHex({ h: hsv.h, s: hsv.s, v: 100 })})`,
            }}
          />
        </div>
      </div>

      {/* Numeric HSV Inputs & HEX Input */}
      <div className="grid grid-cols-4 gap-2 pt-2 border-t border-border">
        <div>
          <label className="block text-[10px] font-semibold uppercase text-muted-foreground mb-1">
            Hex
          </label>
          <div className="relative">
            <Input
              value={hexInput}
              onChange={(e) => {
                const val = e.target.value
                setHexInput(val)
                if (/^#?[0-9A-Fa-f]{6}$/.test(val)) {
                  const normalized = val.startsWith("#") ? val : `#${val}`
                  setHsv(hexToHsv(normalized))
                  onChange(normalized)
                }
              }}
              className="h-8 px-2 font-mono text-xs text-foreground uppercase"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-muted-foreground mb-1">
            H (0-360)
          </label>
          <Input
            type="number"
            min={0}
            max={360}
            value={hsv.h}
            onChange={(e) => updateHsv({ ...hsv, h: Number(e.target.value) || 0 })}
            className="h-8 px-2 font-mono text-xs"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-muted-foreground mb-1">
            S (0-100)
          </label>
          <Input
            type="number"
            min={0}
            max={100}
            value={hsv.s}
            onChange={(e) => updateHsv({ ...hsv, s: Number(e.target.value) || 0 })}
            className="h-8 px-2 font-mono text-xs"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase text-muted-foreground mb-1">
            V (0-100)
          </label>
          <Input
            type="number"
            min={0}
            max={100}
            value={hsv.v}
            onChange={(e) => updateHsv({ ...hsv, v: Number(e.target.value) || 0 })}
            className="h-8 px-2 font-mono text-xs"
          />
        </div>
      </div>

      {/* Preset Swatches Palette & Copy Button */}
      <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap flex-1">
          {PRESET_SWATCHES.map((swatchHex) => (
            <button
              key={swatchHex}
              type="button"
              onClick={() => {
                setHsv(hexToHsv(swatchHex))
                setHexInput(swatchHex)
                onChange(swatchHex)
              }}
              className={cn(
                "w-5 h-5 rounded-md transition-transform hover:scale-110 cursor-pointer border border-black/10 shadow-2xs",
                color.toLowerCase() === swatchHex.toLowerCase() ? "ring-2 ring-primary ring-offset-1 scale-110" : ""
              )}
              style={{ backgroundColor: swatchHex }}
              title={`Select ${swatchHex}`}
            />
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={copyHex}
          className="h-7 text-xs px-2 gap-1.5"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>
    </div>
  )
}
