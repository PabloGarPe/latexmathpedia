"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { formatNumber, formatPercent } from "@/lib/tools/format"
import { lowRank, svd } from "@/lib/tools/numeric/orthogonal"

export const IMAGE_SIZE = 64

export const PRESETS = [
  { value: "carita", label: "Carita" },
  { value: "paisaje", label: "Paisaje" },
  { value: "tablero", label: "Tablero con degradado" },
] as const
export type Preset = (typeof PRESETS)[number]["value"]

// Imágenes de ejemplo dibujadas por fórmula: grises de 0 a 255.
function presetImage(preset: Preset): number[][] {
  return Array.from({ length: IMAGE_SIZE }, (_, row) =>
    Array.from({ length: IMAGE_SIZE }, (_, column) => {
      const x = (column / (IMAGE_SIZE - 1)) * 2 - 1
      const y = (row / (IMAGE_SIZE - 1)) * 2 - 1
      if (preset === "tablero") return (Math.floor(column / 8) + Math.floor(row / 8)) % 2 ? 60 + 70 * (x + 1) : 230 - 40 * (y + 1)
      if (preset === "paisaje") {
        if (Math.hypot(x - 0.45, y + 0.5) < 0.22) return 250
        if (y > 0.45) return 60 + 25 * Math.sin(12 * x + 30 * y)
        if (y > 0.45 - 0.9 * (1 - Math.abs(x + 0.35) * 1.6) || y > 0.45 - 0.6 * (1 - Math.abs(x - 0.4) * 2)) return 95
        return 180 - 50 * y
      }
      const face = Math.hypot(x, y)
      if (Math.hypot(x + 0.32, y + 0.25) < 0.12 || Math.hypot(x - 0.32, y + 0.25) < 0.12) return 25
      if (Math.abs(Math.hypot(x, y - 0.05) - 0.45) < 0.06 && y > 0.2) return 25
      return face < 0.82 ? 205 : face < 0.9 ? 40 : 110 + 60 * x
    }),
  )
}

function Picture({ pixels, label }: { pixels: number[][]; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = ref.current?.getContext("2d")
    if (!context) return
    const data = context.createImageData(IMAGE_SIZE, IMAGE_SIZE)
    pixels.forEach((row, i) =>
      row.forEach((value, j) => {
        const gray = Math.max(0, Math.min(255, Math.round(value)))
        data.data.set([gray, gray, gray, 255], (i * IMAGE_SIZE + j) * 4)
      }),
    )
    context.putImageData(data, 0, 0)
  }, [pixels])
  return (
    <figure className="min-w-0">
      <canvas ref={ref} width={IMAGE_SIZE} height={IMAGE_SIZE} role="img" aria-label={label} className="aspect-square w-full rounded-lg border [image-rendering:pixelated]" />
      <figcaption className="mt-1 text-center text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  )
}

// La imagen se lee en el navegador: no se envía a ningún sitio.
async function readImage(file: File): Promise<number[][]> {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement("canvas")
  canvas.width = IMAGE_SIZE
  canvas.height = IMAGE_SIZE
  const context = canvas.getContext("2d")!
  const side = Math.min(bitmap.width, bitmap.height)
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, IMAGE_SIZE, IMAGE_SIZE)
  const { data } = context.getImageData(0, 0, IMAGE_SIZE, IMAGE_SIZE)
  return Array.from({ length: IMAGE_SIZE }, (_, i) =>
    Array.from({ length: IMAGE_SIZE }, (_, j) => {
      const at = (i * IMAGE_SIZE + j) * 4
      return 0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2]
    }),
  )
}

export function ImageCompression({ preset, rank }: { preset: Preset; rank: number }) {
  const [uploaded, setUploaded] = useState<number[][] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const original = useMemo(() => uploaded ?? presetImage(preset), [preset, uploaded])
  const decomposition = useMemo(() => svd(original), [original])
  const k = Math.min(rank, IMAGE_SIZE)
  const approximation = useMemo(() => lowRank(decomposition, k), [decomposition, k])
  const { s } = decomposition
  const total = s.reduce((sum, value) => sum + value * value, 0)
  const tail = s.slice(k).reduce((sum, value) => sum + value * value, 0)
  const stored = k * (2 * IMAGE_SIZE + 1)

  return (
    <>
      <ResultCard label={`Aproximación de rango ${k}`} value={total ? formatPercent((total - tail) / total) : "—"} detail={`de la «energía» Σσᵢ². Se guardan ${stored} números en lugar de ${IMAGE_SIZE * IMAGE_SIZE}`} />
      <div className="grid grid-cols-2 gap-3 rounded-xl border bg-card p-4">
        <Picture pixels={original} label={`Original ${IMAGE_SIZE}×${IMAGE_SIZE} (rango ${decomposition.rank})`} />
        <Picture pixels={approximation} label={`Rango ${k}`} />
      </div>
      <label className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm">
        <span>Probar con tu imagen (no sale del navegador)</span>
        <input
          type="file"
          accept="image/*"
          className="max-w-full text-xs"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (!file) return setUploaded(null)
            readImage(file).then(
              (pixels) => {
                setError(null)
                setUploaded(pixels)
              },
              () => setError("No se ha podido leer esa imagen."),
            )
          }}
        />
      </label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <StatGrid>
        <Stat label="Error ‖A − Aₖ‖₂ = σₖ₊₁" value={formatNumber(s[k] ?? 0, 4)} />
        <Stat label="Error ‖A − Aₖ‖_F" value={formatNumber(Math.sqrt(tail), 4)} />
        <Stat label="Tamaño guardado" value={formatPercent(stored / (IMAGE_SIZE * IMAGE_SIZE))} />
      </StatGrid>
      <PlotChart
        yLog
        label="Valores singulares de la imagen, de mayor a menor"
        xLabel="i"
        series={[
          { label: "σᵢ", ...SERIES_STYLES[0], points: s.map((value, i) => ({ x: i + 1, y: value })) },
          { label: "σₖ", className: "fill-foreground", dots: true, points: [{ x: k, y: s[k - 1] ?? NaN }] },
        ]}
      />
    </>
  )
}
