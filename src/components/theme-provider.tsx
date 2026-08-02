"use client"

// This provider intentionally hydrates persisted theme state from localStorage
// in an effect after mount; the set-state-in-effect rule doesn't apply to
// external-storage hydration.
/* eslint-disable react-hooks/set-state-in-effect */

import * as React from "react"

export type ThemeMode = "light" | "dark" | "system"

export type ColorPreset =
  | "indigo"
  | "violet"
  | "emerald"
  | "ocean"
  | "rose"
  | "amber"
  | "obsidian"

export type ButtonRadius = "sm" | "md" | "lg" | "full"

export interface AccentColorConfig {
  name: ColorPreset
  label: string
  primary: string // Main brand color
  primaryHover: string
  foreground: string // Text on primary
  ring: string
}

export const ACCENT_PRESETS: Record<ColorPreset, AccentColorConfig> = {
  indigo: {
    name: "indigo",
    label: "Indigo",
    primary: "#6366f1",
    primaryHover: "#4f46e5",
    foreground: "#ffffff",
    ring: "rgba(99, 102, 241, 0.4)",
  },
  violet: {
    name: "violet",
    label: "Violet",
    primary: "#8b5cf6",
    primaryHover: "#7c3aed",
    foreground: "#ffffff",
    ring: "rgba(139, 92, 246, 0.4)",
  },
  emerald: {
    name: "emerald",
    label: "Emerald",
    primary: "#10b981",
    primaryHover: "#059669",
    foreground: "#ffffff",
    ring: "rgba(16, 185, 129, 0.4)",
  },
  ocean: {
    name: "ocean",
    label: "Ocean Blue",
    primary: "#0284c7",
    primaryHover: "#0369a1",
    foreground: "#ffffff",
    ring: "rgba(2, 132, 199, 0.4)",
  },
  rose: {
    name: "rose",
    label: "Rose",
    primary: "#f43f5e",
    primaryHover: "#e11d48",
    foreground: "#ffffff",
    ring: "rgba(244, 63, 94, 0.4)",
  },
  amber: {
    name: "amber",
    label: "Warm Amber",
    primary: "#f59e0b",
    primaryHover: "#d97706",
    foreground: "#ffffff",
    ring: "rgba(245, 158, 11, 0.4)",
  },
  obsidian: {
    name: "obsidian",
    label: "Obsidian",
    primary: "#18181b",
    primaryHover: "#27272a",
    foreground: "#ffffff",
    ring: "rgba(24, 24, 27, 0.3)",
  },
}

interface ThemeContextType {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  colorPreset: ColorPreset | "custom"
  customColor: string
  setColorPreset: (preset: ColorPreset | "custom") => void
  setCustomColor: (hex: string) => void
  buttonRadius: ButtonRadius
  setButtonRadius: (radius: ButtonRadius) => void
  activePrimaryColor: string
}

const ThemeContext = React.createContext<ThemeContextType | undefined>(undefined)

const MODE_KEY = "kai_theme_mode"
const PRESET_KEY = "kai_theme_preset"
const CUSTOM_HEX_KEY = "kai_theme_custom_hex"
const RADIUS_KEY = "kai_button_radius"

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = React.useState<ThemeMode>("system")
  const [colorPreset, setColorPresetState] = React.useState<ColorPreset | "custom">("indigo")
  const [customColor, setCustomColorState] = React.useState<string>("#6366f1")
  const [buttonRadius, setButtonRadiusState] = React.useState<ButtonRadius>("lg")
  const [mounted, setMounted] = React.useState(false)

  // Load from localStorage on mount
  React.useEffect(() => {
    try {
      const savedMode = localStorage.getItem(MODE_KEY) as ThemeMode
      if (savedMode && ["light", "dark", "system"].includes(savedMode)) {
        setModeState(savedMode)
      }
      const savedPreset = localStorage.getItem(PRESET_KEY) as ColorPreset | "custom"
      if (savedPreset) {
        setColorPresetState(savedPreset)
      }
      const savedCustom = localStorage.getItem(CUSTOM_HEX_KEY)
      if (savedCustom) {
        setCustomColorState(savedCustom)
      }
      const savedRadius = localStorage.getItem(RADIUS_KEY) as ButtonRadius
      if (savedRadius && ["sm", "md", "lg", "full"].includes(savedRadius)) {
        setButtonRadiusState(savedRadius)
      }
    } catch {
      // Ignore SSR/storage errors
    }
    setMounted(true)
  }, [])

  // Resolve active primary color
  const activePrimaryColor = React.useMemo(() => {
    if (colorPreset === "custom" && customColor) {
      return customColor
    }
    const preset = ACCENT_PRESETS[colorPreset as ColorPreset] || ACCENT_PRESETS.indigo
    return preset.primary
  }, [colorPreset, customColor])

  // Apply dark mode class and dynamic CSS variables
  React.useEffect(() => {
    if (!mounted) return

    const root = document.documentElement

    // 1. Dark Mode Handling
    const applyDarkMode = (isDark: boolean) => {
      if (isDark) {
        root.classList.add("dark")
      } else {
        root.classList.remove("dark")
      }
    }

    if (mode === "dark") {
      applyDarkMode(true)
    } else if (mode === "light") {
      applyDarkMode(false)
    } else {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
      applyDarkMode(mediaQuery.matches)

      const handler = (e: MediaQueryListEvent) => applyDarkMode(e.matches)
      mediaQuery.addEventListener("change", handler)
      return () => mediaQuery.removeEventListener("change", handler)
    }
  }, [mode, mounted])

  // Apply dynamic accent color CSS variables and radius
  React.useEffect(() => {
    if (!mounted) return

    const root = document.documentElement

    let primary = activePrimaryColor
    let primaryHover = activePrimaryColor
    let ring = `${activePrimaryColor}66`

    if (colorPreset !== "custom" && ACCENT_PRESETS[colorPreset as ColorPreset]) {
      const preset = ACCENT_PRESETS[colorPreset as ColorPreset]
      primary = preset.primary
      primaryHover = preset.primaryHover
      ring = preset.ring
    }

    root.style.setProperty("--primary", primary)
    root.style.setProperty("--primary-hover", primaryHover)
    root.style.setProperty("--color-ring", ring)

    // Button radius map
    const radiusMap: Record<ButtonRadius, string> = {
      sm: "6px",
      md: "10px",
      lg: "14px", // Sleek rounded-xl feel
      full: "9999px",
    }
    root.style.setProperty("--radius-button", radiusMap[buttonRadius])
  }, [activePrimaryColor, colorPreset, buttonRadius, mounted])

  const setMode = (newMode: ThemeMode) => {
    setModeState(newMode)
    try {
      localStorage.setItem(MODE_KEY, newMode)
    } catch {}
  }

  const setColorPreset = (newPreset: ColorPreset | "custom") => {
    setColorPresetState(newPreset)
    try {
      localStorage.setItem(PRESET_KEY, newPreset)
    } catch {}
  }

  const setCustomColor = (hex: string) => {
    setCustomColorState(hex)
    try {
      localStorage.setItem(CUSTOM_HEX_KEY, hex)
    } catch {}
  }

  const setButtonRadius = (radius: ButtonRadius) => {
    setButtonRadiusState(radius)
    try {
      localStorage.setItem(RADIUS_KEY, radius)
    } catch {}
  }

  const contextValue = React.useMemo(
    () => ({
      mode,
      setMode,
      colorPreset,
      customColor,
      setColorPreset,
      setCustomColor,
      buttonRadius,
      setButtonRadius,
      activePrimaryColor,
    }),
    [mode, colorPreset, customColor, buttonRadius, activePrimaryColor]
  )

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = React.useContext(ThemeContext)
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }
  return context
}
