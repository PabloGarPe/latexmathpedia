// Contraste de color según WCAG 2.x, simulación de daltonismo y búsqueda del color más cercano que cumple.
// Usa `culori` (analizador de colores CSS, OKLCH, razón de contraste y recorte al gamut): escribirlo a mano
// era posible, pero el analizador de nombres, `rgb()`, `hsl()` y `oklch()` es justo lo que sale caro. La
// simulación de daltonismo es propia (ver `simulate`). Puro, sin React.
import { clampChroma, formatHex, oklch, parse, rgb as toRgbMode, wcagContrast, type Color } from "culori"

export type Rgb = { r: number; g: number; b: number }
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }
export type ParsedColor = { rgb: Rgb; alpha: number }

const clamp255 = (value: number) => Math.min(255, Math.max(0, Math.round(value * 255)))
const fromCulori = (color: Color): Rgb => {
  const converted = toRgbMode(color)
  return { r: clamp255(converted?.r ?? 0), g: clamp255(converted?.g ?? 0), b: clamp255(converted?.b ?? 0) }
}
const toCulori = (color: Rgb): Color => ({ mode: "rgb", r: color.r / 255, g: color.g / 255, b: color.b / 255 })

export const hex = (color: Rgb) => formatHex(toCulori(color))

// Cualquier color CSS: `#rgb`, `#rrggbb`, `rgb()`, `hsl()`, `oklch()`, nombres (`rebeccapurple`)…
export function parseColor(text: string): Parsed<ParsedColor> {
  const trimmed = text.trim()
  if (!trimmed) return { ok: false, error: "Escribe un color." }
  const parsed = parse(trimmed)
  if (!parsed) return { ok: false, error: `No entiendo «${trimmed}» como color CSS (prueba #1a2b3c, rgb(26 43 60) o un nombre como tomato).` }
  return { ok: true, value: { rgb: fromCulori(parsed), alpha: parsed.alpha ?? 1 } }
}

// Un color con transparencia se pinta sobre el de debajo.
export function flatten(top: ParsedColor, below: Rgb): Rgb {
  const a = top.alpha
  return { r: Math.round(top.rgb.r * a + below.r * (1 - a)), g: Math.round(top.rgb.g * a + below.g * (1 - a)), b: Math.round(top.rgb.b * a + below.b * (1 - a)) }
}

export const contrastRatio = (a: Rgb, b: Rgb) => wcagContrast(toCulori(a), toCulori(b))

export type Check = { id: string; label: string; threshold: number; pass: boolean }

export function checks(ratio: number): Check[] {
  const rows: [string, string, number][] = [
    ["aa", "AA · texto normal", 4.5],
    ["aa-large", "AA · texto grande", 3],
    ["aaa", "AAA · texto normal", 7],
    ["aaa-large", "AAA · texto grande", 4.5],
    ["ui", "Componentes de interfaz y gráficos (AA)", 3],
  ]
  // El umbral se compara con la razón sin redondear, como hace la norma.
  return rows.map(([id, label, threshold]) => ({ id, label, threshold, pass: ratio >= threshold }))
}

export type Deficiency = "protanopia" | "deuteranopia" | "tritanopia"
export const DEFICIENCIES: { value: Deficiency; label: string; description: string }[] = [
  { value: "protanopia", label: "Protanopia", description: "sin conos sensibles al rojo" },
  { value: "deuteranopia", label: "Deuteranopia", description: "sin conos sensibles al verde" },
  { value: "tritanopia", label: "Tritanopia", description: "sin conos sensibles al azul" },
]

// Matrices de gravedad 1 de Machado, Oliveira y Fernandes (2009). Se aplican a la luz **lineal**: `culori`
// trae las mismas matrices pero las aplica sobre el valor ya codificado en sRGB, y el resultado se desvía.
const MACHADO: Record<Deficiency, number[][]> = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
}
const linearize = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const encode = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)

export function simulate(color: Rgb, kind: Deficiency): Rgb {
  const lin = [color.r, color.g, color.b].map((v) => linearize(v / 255))
  const [r, g, b] = MACHADO[kind].map((row) => encode(Math.min(1, Math.max(0, row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2]))))
  return { r: clamp255(r), g: clamp255(g), b: clamp255(b) }
}

export type Suggestion = { rgb: Rgb; ratio: number }

// El color más cercano a `color` (mismo tono y croma en OKLCH, cambiando solo la luminosidad) que alcanza
// `target` contra `other`. `null` si el original ya cumple o ninguna luminosidad de ese tono llega.
export function nearestPassing(color: Rgb, other: Rgb, target: number): Suggestion | null {
  if (contrastRatio(color, other) >= target) return null
  const base = oklch(toCulori(color))
  const baseL = base?.l ?? 0
  const chroma = base?.c ?? 0
  const hue = base?.h
  const STEPS = 1000
  let best: (Suggestion & { distance: number }) | null = null
  for (let i = 0; i <= STEPS; i++) {
    const l = i / STEPS
    const distance = Math.abs(l - baseL)
    if (best && distance >= best.distance) continue
    const candidate = fromCulori(clampChroma({ mode: "oklch", l, c: chroma, h: hue }, "oklch"))
    const ratio = contrastRatio(candidate, other)
    if (ratio >= target) best = { rgb: candidate, ratio, distance }
  }
  return best ? { rgb: best.rgb, ratio: best.ratio } : null
}
