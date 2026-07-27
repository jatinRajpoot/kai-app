export interface HSV {
  h: number // 0 to 360
  s: number // 0 to 100
  v: number // 0 to 100
}

export interface RGB {
  r: number // 0 to 255
  g: number // 0 to 255
  b: number // 0 to 255
}

/**
 * Convert HEX string (#RRGGBB or #RGB) to RGB object
 */
export function hexToRgb(hex: string): RGB {
  let cleanHex = hex.trim().replace(/^#/, "")
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split("")
      .map((c) => c + c)
      .join("")
  }
  const num = parseInt(cleanHex, 16)
  if (isNaN(num) || (cleanHex.length !== 6 && cleanHex.length !== 8)) {
    return { r: 99, g: 102, b: 241 } // Default indigo fallback
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  }
}

/**
 * Convert RGB object to HEX string (#rrggbb)
 */
export function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (c: number) => {
    const hex = Math.max(0, Math.min(255, Math.round(c))).toString(16)
    return hex.length === 1 ? "0" + hex : hex
  }
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

/**
 * Convert RGB to HSV
 */
export function rgbToHsv({ r, g, b }: RGB): HSV {
  const rNorm = r / 255
  const gNorm = g / 255
  const bNorm = b / 255

  const max = Math.max(rNorm, gNorm, bNorm)
  const min = Math.min(rNorm, gNorm, bNorm)
  const delta = max - min

  let h = 0
  let s = 0
  const v = max * 100

  if (max !== 0) {
    s = (delta / max) * 100
  }

  if (delta !== 0) {
    if (max === rNorm) {
      h = ((gNorm - bNorm) / delta) % 6
    } else if (max === gNorm) {
      h = (bNorm - rNorm) / delta + 2
    } else {
      h = (rNorm - gNorm) / delta + 4
    }
    h = Math.round(h * 60)
    if (h < 0) h += 360
  }

  return {
    h: Math.round(h),
    s: Math.round(s),
    v: Math.round(v),
  }
}

/**
 * Convert HSV to RGB
 */
export function hsvToRgb({ h, s, v }: HSV): RGB {
  const hNorm = ((h % 360) + 360) % 360
  const sNorm = Math.max(0, Math.min(100, s)) / 100
  const vNorm = Math.max(0, Math.min(100, v)) / 100

  const c = vNorm * sNorm
  const x = c * (1 - Math.abs(((hNorm / 60) % 2) - 1))
  const m = vNorm - c

  let r1 = 0,
    g1 = 0,
    b1 = 0

  if (hNorm >= 0 && hNorm < 60) {
    r1 = c
    g1 = x
    b1 = 0
  } else if (hNorm >= 60 && hNorm < 120) {
    r1 = x
    g1 = c
    b1 = 0
  } else if (hNorm >= 120 && hNorm < 180) {
    r1 = 0
    g1 = c
    b1 = x
  } else if (hNorm >= 180 && hNorm < 240) {
    r1 = 0
    g1 = x
    b1 = c
  } else if (hNorm >= 240 && hNorm < 300) {
    r1 = x
    g1 = 0
    b1 = c
  } else {
    r1 = c
    g1 = 0
    b1 = x
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  }
}

/**
 * Convert HEX to HSV
 */
export function hexToHsv(hex: string): HSV {
  return rgbToHsv(hexToRgb(hex))
}

/**
 * Convert HSV to HEX
 */
export function hsvToHex(hsv: HSV): string {
  return rgbToHex(hsvToRgb(hsv))
}
